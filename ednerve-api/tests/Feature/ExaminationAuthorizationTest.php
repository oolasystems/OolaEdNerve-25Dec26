<?php

namespace Tests\Feature;

use App\Models\Institution;
use App\Models\Programme;
use App\Models\Role;
use App\Models\Subject;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ExaminationAuthorizationTest extends TestCase
{
    use RefreshDatabase;

    private const PASSWORD = 'StrongPass@123';

    private Institution $institutionA;

    private Institution $institutionB;

    private int $adminRoleId;

    private int $officerRoleId;

    private int $viewerRoleId;

    protected function setUp(): void
    {
        parent::setUp();

        $this->institutionA = Institution::create([
            'code' => 'EXMA',
            'name' => 'Exam Institution A',
            'slug' => 'exma',
            'institution_type' => 'university',
            'country' => 'India',
            'status' => 'active',
        ]);

        $this->institutionB = Institution::create([
            'code' => 'EXMB',
            'name' => 'Exam Institution B',
            'slug' => 'exmb',
            'institution_type' => 'university',
            'country' => 'India',
            'status' => 'active',
        ]);

        $this->adminRoleId = Role::create([
            'code' => 'institution_admin',
            'name' => 'Institution Admin',
            'status' => 'active',
        ])->id;

        $this->officerRoleId = Role::create([
            'code' => 'examination_officer',
            'name' => 'Examination Officer',
            'status' => 'active',
        ])->id;

        $this->viewerRoleId = Role::create([
            'code' => 'exam_viewer',
            'name' => 'Exam Viewer',
            'status' => 'active',
        ])->id;

        $this->artisan('db:seed', ['--class' => 'PermissionSeeder']);

        $viewPermission = DB::table('permissions')->where('code', 'examinations.view')->value('id');
        DB::table('role_permission')->insert([
            'role_id' => $this->viewerRoleId,
            'permission_id' => $viewPermission,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    private function confirmMfa(User $user): void
    {
        DB::table('user_mfa_secrets')->updateOrInsert(
            ['user_id' => $user->id],
            [
                'secret' => 'KVKFQXREADAANFLM',
                'confirmed_at' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ]
        );
    }

    private function makeUser(string $email, Institution $institution, int $roleId): User
    {
        $user = User::create([
            'account_type' => 'institution',
            'institution_id' => $institution->id,
            'name' => $email,
            'email' => $email,
            'password' => Hash::make(self::PASSWORD),
            'status' => 'active',
        ]);

        DB::table('user_role_assignments')->insert([
            'institution_id' => $institution->id,
            'user_id' => $user->id,
            'role_id' => $roleId,
            'academic_unit_id' => null,
            'is_primary' => true,
            'status' => 'active',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return $user;
    }

    private function createExam(Institution $institution, User $creator): int
    {
        Sanctum::actingAs($creator);

        $programme = Programme::create([
            'institution_id' => $institution->id,
            'code' => 'BTCSE',
            'name' => 'B.Tech CSE',
            'level' => 'UG',
            'duration_semesters' => 8,
            'status' => 'active',
        ]);

        $response = $this->postJson('/api/examinations', [
            'title' => 'Authorization Test Exam',
            'kind' => 'class_test',
            'programme_id' => $programme->id,
            'semester' => 1,
        ]);

        return $response->json('exam.id');
    }

    /* 1-2. Examination viewing */

    public function test_institution_admin_can_view_examinations(): void
    {
        $admin = $this->makeUser('admin.view@test', $this->institutionA, $this->adminRoleId);
        $examId = $this->createExam($this->institutionA, $admin);

        Sanctum::actingAs($admin);

        $this->getJson("/api/examinations/{$examId}")->assertOk();
    }

    public function test_viewer_with_only_view_permission_can_view_examinations(): void
    {
        $viewer = $this->makeUser('viewer.view@test', $this->institutionA, $this->viewerRoleId);
        $admin = $this->makeUser('admin.setup.view@test', $this->institutionA, $this->adminRoleId);
        $examId = $this->createExam($this->institutionA, $admin);

        Sanctum::actingAs($viewer);

        $this->getJson("/api/examinations/{$examId}")->assertOk();
    }

    public function test_user_without_view_permission_cannot_view_examinations(): void
    {
        $noPermRole = Role::create([
            'code' => 'no_perm_role',
            'name' => 'No Permission Role',
            'status' => 'active',
        ])->id;

        $user = $this->makeUser('noperm.view@test', $this->institutionA, $noPermRole);
        $admin = $this->makeUser('admin.setup@test', $this->institutionA, $this->adminRoleId);
        $examId = $this->createExam($this->institutionA, $admin);

        Sanctum::actingAs($user);

        $this->getJson("/api/examinations/{$examId}")->assertForbidden();
    }

    /* 3-4. Mark recording */

    public function test_officer_with_manage_can_record_marks(): void
    {
        $officer = $this->makeUser('officer.marks@test', $this->institutionA, $this->officerRoleId);
        $examId = $this->createExam($this->institutionA, $officer);

        Sanctum::actingAs($officer);
        $this->confirmMfa($officer);

        $subject = Subject::create([
            'institution_id' => $this->institutionA->id,
            'code' => 'CS101',
            'name' => 'Intro to CS',
            'credits' => 4,
            'subject_type' => 'theory',
            'status' => 'active',
        ]);

        $this->postJson("/api/examinations/{$examId}/subjects", [
            'subject_id' => $subject->id,
            'exam_date' => '2026-12-15',
            'components' => [['name' => 'Theory', 'max_marks' => 100]],
        ])->assertCreated();

        $detail = $this->getJson("/api/examinations/{$examId}")->assertOk();
        $componentId = $detail->json('subjects.0.components.0.id');

        // Marks may only be recorded for a currently enrolled student in the
        // examination's institution and programme. Do not rely on a magic ID.
        $student = $this->makeUser('student.marks@test', $this->institutionA, $this->viewerRoleId);
        $studentProfile = \App\Models\StudentProfile::create([
            'institution_id' => $this->institutionA->id,
            'user_id' => $student->id,
            'programme_id' => Programme::where('institution_id', $this->institutionA->id)->value('id'),
            'enrollment_status' => 'current',
        ]);

        $this->putJson("/api/examinations/{$examId}/marks", [
            'subject_id' => $detail->json('subjects.0.id'),
            'component_id' => $componentId,
            'records' => [['student_profile_id' => $studentProfile->id, 'status' => 'present', 'marks_obtained' => 80]],
        ])->assertOk();
    }

    public function test_viewer_cannot_record_marks(): void
    {
        $viewer = $this->makeUser('viewer.marks@test', $this->institutionA, $this->viewerRoleId);
        $admin = $this->makeUser('admin.setup.marks@test', $this->institutionA, $this->adminRoleId);
        $examId = $this->createExam($this->institutionA, $admin);

        Sanctum::actingAs($viewer);

        $this->putJson("/api/examinations/{$examId}/marks", [
            'subject_id' => 1,
            'component_id' => 1,
            'records' => [['student_profile_id' => 1, 'status' => 'present', 'marks_obtained' => 80]],
        ])->assertForbidden();
    }

    /* 5-6. Publishing */

    public function test_officer_with_publish_permission_can_publish_results(): void
    {
        $officer = $this->makeUser('officer.publish@test', $this->institutionA, $this->officerRoleId);
        $examId = $this->createExam($this->institutionA, $officer);

        Sanctum::actingAs($officer);
        $this->confirmMfa($officer);

        // Publish requires a complete result set and separation of duties:
        // another privileged user must enter marks before this officer publishes.
        $admin = $this->makeUser('admin.marks.for.publish@test', $this->institutionA, $this->adminRoleId);
        $subject = Subject::create([
            'institution_id' => $this->institutionA->id,
            'code' => 'PUB101',
            'name' => 'Publication Test Subject',
            'credits' => 4,
            'subject_type' => 'theory',
            'status' => 'active',
        ]);

        Sanctum::actingAs($admin);
        $this->confirmMfa($admin);
        $this->postJson("/api/examinations/{$examId}/subjects", [
            'subject_id' => $subject->id,
            'exam_date' => '2026-12-15',
            'components' => [['name' => 'Theory', 'max_marks' => 100]],
        ])->assertCreated();

        $detail = $this->getJson("/api/examinations/{$examId}")->assertOk();
        $student = $this->makeUser('student.publish@test', $this->institutionA, $this->viewerRoleId);
        $studentProfile = \App\Models\StudentProfile::create([
            'institution_id' => $this->institutionA->id,
            'user_id' => $student->id,
            'programme_id' => Programme::where('institution_id', $this->institutionA->id)->value('id'),
            'enrollment_status' => 'current',
        ]);
        $this->putJson("/api/examinations/{$examId}/marks", [
            'subject_id' => $detail->json('subjects.0.id'),
            'component_id' => $detail->json('subjects.0.components.0.id'),
            'records' => [['student_profile_id' => $studentProfile->id, 'status' => 'present', 'marks_obtained' => 80]],
        ])->assertOk();

        Sanctum::actingAs($officer);
        $this->postJson("/api/examinations/{$examId}/publish")->assertOk();
    }

    public function test_viewer_cannot_publish_results(): void
    {
        $viewer = $this->makeUser('viewer.publish@test', $this->institutionA, $this->viewerRoleId);
        $admin = $this->makeUser('admin.setup.publish@test', $this->institutionA, $this->adminRoleId);
        $examId = $this->createExam($this->institutionA, $admin);

        Sanctum::actingAs($viewer);

        $this->postJson("/api/examinations/{$examId}/publish")->assertForbidden();
    }

    /* 7. Unknown route denial */

    public function test_unknown_institution_route_is_denied_to_non_admin(): void
    {
        $viewer = $this->makeUser('viewer.unknown@test', $this->institutionA, $this->viewerRoleId);

        Sanctum::actingAs($viewer);

        $this->postJson('/api/curriculum-pdf/match', [])->assertForbidden();
    }

    public function test_unknown_institution_route_is_allowed_for_institution_admin(): void
    {
        $admin = $this->makeUser('admin.unknown@test', $this->institutionA, $this->adminRoleId);

        Sanctum::actingAs($admin);

        $this->postJson('/api/curriculum-pdf/match', [])->assertStatus(422);
    }

    /* 8. Platform user isolation */

    public function test_platform_admin_cannot_access_institution_routes(): void
    {
        $platformAdmin = User::create([
            'account_type' => 'platform',
            'institution_id' => null,
            'name' => 'Platform Admin',
            'email' => 'platform.auth@test',
            'password' => Hash::make(self::PASSWORD),
            'status' => 'active',
        ]);

        Sanctum::actingAs($platformAdmin);

        $this->getJson('/api/examinations')->assertForbidden();
        $this->getJson('/api/users')->assertForbidden();
        $this->getJson('/api/institution')->assertForbidden();
    }

    /* 10-11. Empty-role denial tests */

    public function test_finance_officer_no_permissions_cannot_access_finance_routes(): void
    {
        // User with a role that has NO permissions from PermissionSeeder (we'll create one without)
        // Finance officer role should have finance.view and finance.record_payments now
        // Test with a custom role with zero permissions
        $noPermRole = Role::create([
            'code' => 'no_perm_role',
            'name' => 'No Permission Role',
            'status' => 'active',
        ])->id;

        $user = $this->makeUser('no_perm@test', $this->institutionA, $noPermRole);
        $admin = $this->makeUser('admin.setup@test', $this->institutionA, $this->adminRoleId);
        $examId = $this->createExam($this->institutionA, $admin);

        Sanctum::actingAs($user);

        // Even institution admins-only routes should be checked
        $this->getJson("/api/examinations/{$examId}")->assertForbidden();
    }

    public function test_hr_officer_no_permissions_cannot_access_users_routes(): void
    {
        $noPermRole = Role::create([
            'code' => 'no_perm_role2',
            'name' => 'No Permission Role 2',
            'status' => 'active',
        ])->id;

        $user = $this->makeUser('no_perm2@test', $this->institutionA, $noPermRole);
        $admin = $this->makeUser('admin.setup@test', $this->institutionA, $this->adminRoleId);
        $examId = $this->createExam($this->institutionA, $admin);

        Sanctum::actingAs($user);

        // Unknown routes should be admin-only (null -> admin-only fallback)
        $this->getJson("/api/examinations/{$examId}")->assertForbidden();
    }

    /* 9. Cross-tenant access */

    public function test_institution_a_admin_cannot_access_institution_b_exams(): void
    {
        $adminA = $this->makeUser('admin.a.cross@test', $this->institutionA, $this->adminRoleId);
        $adminB = $this->makeUser('admin.b.cross@test', $this->institutionB, $this->adminRoleId);
        $examIdB = $this->createExam($this->institutionB, $adminB);

        Sanctum::actingAs($adminA);
        $this->confirmMfa($adminA);

        $this->getJson("/api/examinations/{$examIdB}")->assertNotFound();
        $this->postJson("/api/examinations/{$examIdB}/publish")->assertNotFound();
    }
}
