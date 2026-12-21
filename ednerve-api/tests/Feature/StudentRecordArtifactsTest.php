<?php

namespace Tests\Feature;

use App\Models\Institution;
use App\Models\Role;
use App\Models\StudentProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class StudentRecordArtifactsTest extends TestCase
{
    use RefreshDatabase;

    private Institution $institutionA;

    private Institution $institutionB;

    private int $adminRoleId;

    protected function setUp(): void
    {
        parent::setUp();
        $this->institutionA = $this->makeInstitution('ART-A');
        $this->institutionB = $this->makeInstitution('ART-B');
        $this->adminRoleId = Role::create(['code' => 'institution_admin', 'name' => 'Administrator', 'status' => 'active'])->id;
        $this->artisan('db:seed', ['--class' => 'PermissionSeeder']);
        Storage::fake('local');
    }

    private function makeInstitution(string $code): Institution
    {
        return Institution::create([
            'code' => $code, 'name' => $code, 'slug' => strtolower($code),
            'institution_type' => 'university', 'country' => 'India', 'status' => 'active',
        ]);
    }

    private function makeUser(Institution $institution, string $email, bool $admin = false): User
    {
        $user = User::create([
            'account_type' => 'institution', 'institution_id' => $institution->id,
            'name' => 'Test Admin', 'email' => $email, 'password' => Hash::make('StrongPass@123'), 'status' => 'active',
        ]);
        if ($admin) {
            DB::table('user_role_assignments')->insert([
                'institution_id' => $institution->id, 'user_id' => $user->id, 'role_id' => $this->adminRoleId,
                'academic_unit_id' => null, 'is_primary' => true, 'status' => 'active',
                'created_at' => now(), 'updated_at' => now(),
            ]);
        }

        return $user;
    }

    private function makeStudent(Institution $institution, string $email): StudentProfile
    {
        $user = $this->makeUser($institution, $email);

        return StudentProfile::create([
            'institution_id' => $institution->id, 'user_id' => $user->id, 'enrollment_status' => 'current',
        ]);
    }

    public function test_document_upload_review_download_and_audit_are_institution_scoped(): void
    {
        $admin = $this->makeUser($this->institutionA, 'admin.art-a@test', true);
        $student = $this->makeStudent($this->institutionA, 'student.art-a@test');
        $foreignStudent = $this->makeStudent($this->institutionB, 'student.art-b@test');
        Sanctum::actingAs($admin);

        $this->post("/api/students/{$student->id}/documents", [
            'document_type' => 'transcript',
            'file' => UploadedFile::fake()->createWithContent('transcript.pdf', '%PDF test document'),
        ])->assertCreated()->assertJsonPath('document.verification_status', 'pending');

        $documentId = (int) DB::table('student_documents')->value('id');
        $this->patchJson("/api/students/{$student->id}/documents/{$documentId}/verification", [
            'verification_status' => 'verified', 'verification_remarks' => 'Checked against original.',
        ])->assertOk()->assertJsonPath('document.verification_status', 'verified');
        $this->get("/api/students/{$student->id}/documents/{$documentId}/download")->assertOk();
        $this->getJson("/api/students/{$foreignStudent->id}/documents")->assertNotFound();
        $this->getJson("/api/students/{$student->id}/audit-trail")->assertOk()
            ->assertJsonFragment(['event' => 'student_document.uploaded'])
            ->assertJsonFragment(['event' => 'student_document.reviewed']);

        $this->deleteJson("/api/students/{$student->id}/documents/{$documentId}")
            ->assertUnprocessable();
    }

    public function test_unverified_document_can_be_deleted_and_action_is_audited(): void
    {
        $admin = $this->makeUser($this->institutionA, 'admin.delete-doc@test', true);
        $student = $this->makeStudent($this->institutionA, 'student.delete-doc@test');
        Sanctum::actingAs($admin);
        $this->post("/api/students/{$student->id}/documents", [
            'document_type' => 'other', 'file' => UploadedFile::fake()->createWithContent('other.pdf', '%PDF test'),
        ])->assertCreated();
        $documentId = (int) DB::table('student_documents')->value('id');

        $this->deleteJson("/api/students/{$student->id}/documents/{$documentId}")->assertOk();
        $this->assertDatabaseMissing('student_documents', ['id' => $documentId]);
        $this->getJson("/api/students/{$student->id}/audit-trail")->assertOk()
            ->assertJsonFragment(['event' => 'student_document.deleted']);
    }

    public function test_document_file_validation_and_foreign_student_access_are_enforced(): void
    {
        $admin = $this->makeUser($this->institutionA, 'admin.validation@test', true);
        $student = $this->makeStudent($this->institutionB, 'student.foreign@test');
        Sanctum::actingAs($admin);

        $this->postJson("/api/students/{$student->id}/documents", [
            'document_type' => 'unknown', 'file' => UploadedFile::fake()->create('bad.exe', 10),
        ])->assertNotFound();

        $ownStudent = $this->makeStudent($this->institutionA, 'student.validation@test');
        $this->postJson("/api/students/{$ownStudent->id}/documents", [
            'document_type' => 'other', 'file' => UploadedFile::fake()->create('bad.exe', 10),
        ])->assertUnprocessable()->assertJsonValidationErrors('file');
    }

    public function test_certificate_issue_revoke_and_download_state_are_audited(): void
    {
        $admin = $this->makeUser($this->institutionA, 'admin.certificate@test', true);
        $student = $this->makeStudent($this->institutionA, 'student.certificate@test');
        Sanctum::actingAs($admin);

        $this->post("/api/students/{$student->id}/certificates", [
            'certificate_type' => 'bonafide',
            'title' => 'Bonafide certificate',
            'purpose' => 'Scholarship application',
            'file' => UploadedFile::fake()->createWithContent('bonafide.pdf', '%PDF certificate'),
        ])->assertCreated()->assertJsonPath('certificate.status', 'issued');
        $certificateId = (int) DB::table('student_certificates')->value('id');
        $this->get("/api/students/{$student->id}/certificates/{$certificateId}/download")->assertOk();
        $this->patchJson("/api/students/{$student->id}/certificates/{$certificateId}/revoke", ['reason' => 'Issued with incorrect details.'])
            ->assertOk()->assertJsonPath('certificate.status', 'revoked');
        $this->get("/api/students/{$student->id}/certificates/{$certificateId}/download")->assertNotFound();
        $this->getJson("/api/students/{$student->id}/audit-trail")->assertOk()
            ->assertJsonFragment(['event' => 'student_certificate.issued'])
            ->assertJsonFragment(['event' => 'student_certificate.revoked']);
    }

    public function test_non_admin_without_artifact_permissions_is_denied(): void
    {
        $staff = $this->makeUser($this->institutionA, 'staff.no-artifact-perms@test');
        $student = $this->makeStudent($this->institutionA, 'student.no-artifact-perms@test');
        Sanctum::actingAs($staff);

        $this->getJson("/api/students/{$student->id}/documents")->assertForbidden();
        $this->postJson("/api/students/{$student->id}/certificates", [
            'certificate_type' => 'bonafide', 'title' => 'Unauthorised',
        ])->assertForbidden();
        $this->getJson("/api/students/{$student->id}/audit-trail")->assertForbidden();
    }

    public function test_role_with_view_permission_can_read_vault_but_cannot_upload_or_review(): void
    {
        $role = Role::create(['code' => 'records_reader', 'name' => 'Records Reader', 'status' => 'active']);
        $permissionId = DB::table('permissions')->where('code', 'student_documents.view')->value('id');
        DB::table('role_permission')->insert([
            'role_id' => $role->id, 'permission_id' => $permissionId,
            'created_at' => now(), 'updated_at' => now(),
        ]);
        $reader = $this->makeUser($this->institutionA, 'records.reader@test');
        DB::table('user_role_assignments')->insert([
            'institution_id' => $this->institutionA->id, 'user_id' => $reader->id, 'role_id' => $role->id,
            'academic_unit_id' => null, 'is_primary' => true, 'status' => 'active',
            'created_at' => now(), 'updated_at' => now(),
        ]);
        $student = $this->makeStudent($this->institutionA, 'student.records-reader@test');
        Sanctum::actingAs($reader);

        $this->getJson("/api/students/{$student->id}/documents")->assertOk()->assertJsonCount(0, 'documents');
        $this->postJson("/api/students/{$student->id}/documents", [
            'document_type' => 'other',
        ])->assertForbidden();
        $this->patchJson("/api/students/{$student->id}/documents/1/verification", [
            'verification_status' => 'verified',
        ])->assertForbidden();
    }
}
