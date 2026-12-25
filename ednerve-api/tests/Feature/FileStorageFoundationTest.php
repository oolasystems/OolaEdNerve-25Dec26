<?php

namespace Tests\Feature;

use App\Models\File;
use App\Models\Institution;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Http\UploadedFile;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class FileStorageFoundationTest extends TestCase
{
    use RefreshDatabase;

    private const PASSWORD = 'StrongPass@123';

    private Institution $institutionA;
    private Institution $institutionB;
    private User $adminA;
    private User $adminB;
    private User $staffA;
    private User $studentA;
    private User $platformAdmin;

    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake('public');
        Storage::fake('private');

        $this->institutionA = Institution::create([
            'code' => 'TSTA',
            'name' => 'Institution A',
            'slug' => 'tsta',
            'institution_type' => 'university',
            'country' => 'India',
            'status' => 'active',
        ]);

        $this->institutionB = Institution::create([
            'code' => 'TSTB',
            'name' => 'Institution B',
            'slug' => 'tstb',
            'institution_type' => 'university',
            'country' => 'India',
            'status' => 'active',
        ]);

        $adminRole = Role::create([
            'code' => 'institution_admin',
            'name' => 'Institution Admin',
            'status' => 'active',
        ]);

        $this->adminA = User::create([
            'account_type' => 'institution',
            'institution_id' => $this->institutionA->id,
            'name' => 'Admin A',
            'email' => 'admin-a@test.com',
            'password' => Hash::make(self::PASSWORD),
            'status' => 'active',
        ]);
        $this->adminA->roleAssignments()->create([
            'institution_id' => $this->institutionA->id,
            'role_id' => $adminRole->id,
            'is_primary' => true,
            'status' => 'active',
            'starts_at' => now()->toDateString(),
        ]);

        $this->adminB = User::create([
            'account_type' => 'institution',
            'institution_id' => $this->institutionB->id,
            'name' => 'Admin B',
            'email' => 'admin-b@test.com',
            'password' => Hash::make(self::PASSWORD),
            'status' => 'active',
        ]);
        $this->adminB->roleAssignments()->create([
            'institution_id' => $this->institutionB->id,
            'role_id' => $adminRole->id,
            'is_primary' => true,
            'status' => 'active',
            'starts_at' => now()->toDateString(),
        ]);

        $this->staffA = User::create([
            'account_type' => 'institution',
            'institution_id' => $this->institutionA->id,
            'name' => 'Staff A',
            'email' => 'staff-a@test.com',
            'password' => Hash::make(self::PASSWORD),
            'status' => 'active',
        ]);

        $this->studentA = User::create([
            'account_type' => 'institution',
            'institution_id' => $this->institutionA->id,
            'name' => 'Student A',
            'email' => 'student-a@test.com',
            'password' => Hash::make(self::PASSWORD),
            'status' => 'active',
        ]);

        $this->platformAdmin = User::create([
            'account_type' => 'platform',
            'institution_id' => null,
            'name' => 'Platform Admin',
            'email' => 'platform@test.com',
            'password' => Hash::make(self::PASSWORD),
            'status' => 'active',
        ]);
    }

    private function authAs(User $user): void
    {
        Sanctum::actingAs($user);
    }

    private function uploadFile(string $name = 'test.jpg', int $size = 100): UploadedFile
    {
        return UploadedFile::fake()->image($name)->size($size);
    }

    /** ---- Upload ---- */

    public function test_institution_admin_can_upload_logo(): void
    {
        $this->authAs($this->adminA);

        $response = $this->postJson('/api/institution/logo', [
            'logo' => $this->uploadFile(),
        ]);

        $response->assertStatus(201);
        $this->assertDatabaseHas('file_metadata', [
            'collection' => 'institution_logo',
            'institution_id' => $this->institutionA->id,
            'disk' => 'public',
            'is_current' => true,
        ]);
        $this->assertNotNull($this->institutionA->fresh()->logo_path);
        Storage::disk('public')->assertExists($this->institutionA->fresh()->logo_path);
    }

    public function test_staff_can_upload_student_document(): void
    {
        $this->authAs($this->adminA);

        $response = $this->postJson('/api/files/upload', [
            'file' => UploadedFile::fake()->create('transcript.pdf', 100),
            'collection' => 'student_document',
            'institution_id' => $this->institutionA->id,
        ]);

        $response->assertStatus(201);
        $this->assertDatabaseHas('file_metadata', [
            'collection' => 'student_document',
            'institution_id' => $this->institutionA->id,
            'disk' => 'private',
            'is_current' => true,
        ]);
        Storage::disk('private')->assertExists(
            File::where('collection', 'student_document')->first()->path
        );
    }

    public function test_invalid_file_type_is_rejected(): void
    {
        $this->authAs($this->adminA);

        $response = $this->postJson('/api/files/upload', [
            'file' => UploadedFile::fake()->create('malware.exe', 100),
            'collection' => 'student_document',
            'institution_id' => $this->institutionA->id,
        ]);

        $response->assertStatus(422);
        $this->assertDatabaseCount('file_metadata', 0);
    }

    public function test_file_too_large_is_rejected(): void
    {
        $this->authAs($this->adminA);

        // 3 MB image exceeds 2 MB limit for profile_photo.
        $response = $this->postJson('/api/auth/profile-photo', [
            'photo' => UploadedFile::fake()->image('big.jpg')->size(3000),
        ]);

        $response->assertStatus(422);
    }

    /** ---- Retrieval & Authorization ---- */

    public function test_file_owner_can_download_private_document(): void
    {
        $this->authAs($this->adminA);

        $upload = $this->postJson('/api/files/upload', [
            'file' => UploadedFile::fake()->create('transcript.pdf', 100),
            'collection' => 'student_document',
            'institution_id' => $this->institutionA->id,
        ]);

        $fileId = $response = json_decode($upload->getContent(), true)['file']['id'];

        $download = $this->getJson('/api/files/' . $fileId . '/download');
        $download->assertStatus(200);
    }

    public function test_other_institution_cannot_access_private_document(): void
    {
        $this->authAs($this->adminA);

        $upload = $this->postJson('/api/files/upload', [
            'file' => UploadedFile::fake()->create('transcript.pdf', 100),
            'collection' => 'student_document',
            'institution_id' => $this->institutionA->id,
        ]);
        $fileId = json_decode($upload->getContent(), true)['file']['id'];

        $this->authAs($this->adminB);
        $this->getJson('/api/files/' . $fileId . '/download')
            ->assertStatus(403);
    }

    public function test_platform_admin_can_access_any_public_logo(): void
    {
        $this->authAs($this->adminA);
        $upload = $this->postJson('/api/institution/logo', [
            'logo' => $this->uploadFile(),
        ]);
        $fileId = json_decode($upload->getContent(), true)['file_id'];

        $this->authAs($this->platformAdmin);
        $this->getJson('/api/files/' . $fileId . '/preview')
            ->assertStatus(200);
    }

    /** ---- Versioning / Replace ---- */

    public function test_replacing_file_increments_version(): void
    {
        $this->authAs($this->adminA);

        $upload = $this->postJson('/api/institution/logo', [
            'logo' => $this->uploadFile(),
        ]);
        $fileId = json_decode($upload->getContent(), true)['file_id'];

        $replaced = $this->putJson('/api/files/' . $fileId, [
            'file' => $this->uploadFile(),
        ]);
        $replaced->assertStatus(200);

        $newFileId = json_decode($replaced->getContent(), true)['file']['id'];
        $this->assertSame(2, json_decode($replaced->getContent(), true)['file']['version']);
        $this->assertDatabaseHas('file_metadata', [
            'id' => $newFileId,
            'version' => 2,
            'is_current' => true,
        ]);
        // Old version should no longer be current.
        $this->assertDatabaseMissing('file_metadata', [
            'id' => $fileId,
            'version' => 1,
            'is_current' => true,
        ]);
    }

    public function test_staff_cannot_replace_other_institutions_logo(): void
    {
        $this->authAs($this->adminA);
        $upload = $this->postJson('/api/institution/logo', [
            'logo' => $this->uploadFile(),
        ]);
        $fileId = json_decode($upload->getContent(), true)['file_id'];

        $this->authAs($this->staffA);
        $this->putJson('/api/files/' . $fileId, [
            'file' => $this->uploadFile(),
        ])->assertStatus(403);
    }

    /** ---- Remove ---- */

    public function test_owner_can_remove_profile_photo(): void
    {
        $this->authAs($this->adminA);

        $upload = $this->postJson('/api/auth/profile-photo', [
            'photo' => $this->uploadFile(),
        ]);
        $fileId = json_decode($upload->getContent(), true)['file_id'];

        $remove = $this->deleteJson('/api/auth/profile-photo');
        $remove->assertStatus(200);

        $this->assertDatabaseMissing('file_metadata', [
            'id' => $fileId,
            'is_current' => true,
        ]);
        $this->assertNull($this->adminA->fresh()->profile_photo);
    }

    /** ---- List & Tenant Scoping ---- */

    public function test_list_is_tenant_scoped(): void
    {
        $this->authAs($this->adminA);
        $this->postJson('/api/institution/logo', ['logo' => $this->uploadFile()]);

        $this->authAs($this->adminB);
        $this->postJson('/api/institution/logo', ['logo' => $this->uploadFile()]);

        // Admin A lists own institution's files.
        $this->authAs($this->adminA);
        $list = $this->getJson('/api/files?institution_id=' . $this->institutionA->id);
        $list->assertStatus(200);
        $files = $list->json('files');
        foreach ($files as $file) {
            $this->assertSame($this->institutionA->id, $file['institution_id']);
        }
    }

    public function test_non_platform_admin_cannot_list_other_institution(): void
    {
        $this->authAs($this->adminA);
        $this->postJson('/api/institution/logo', ['logo' => $this->uploadFile()]);

        $this->authAs($this->adminB);
        $this->getJson('/api/files?institution_id=' . $this->institutionA->id)
            ->assertStatus(403);
    }

    public function test_file_metadata_records_checksum_and_mime(): void
    {
        $this->authAs($this->adminA);

        $response = $this->postJson('/api/files/upload', [
            'file' => UploadedFile::fake()->create('doc.pdf', 100),
            'collection' => 'student_document',
            'institution_id' => $this->institutionA->id,
        ]);

        $fileId = json_decode($response->getContent(), true)['file']['id'];
        $record = File::find($fileId);

        $this->assertNotNull($record->checksum_sha256);
        $this->assertSame('application/pdf', $record->mime_type);
        $this->assertSame('private', $record->disk);
        $this->assertSame('student_document', $record->collection);
    }
}
