<?php

namespace Tests\Feature;

use App\Models\Institution;
use App\Models\Role;
use App\Models\StudentProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class StudentPortalTest extends TestCase
{
    use RefreshDatabase;

    private Institution $institution;
    private Role $studentRole;

    protected function setUp(): void
    {
        parent::setUp();

        $this->institution = Institution::create([
            'code' => 'STUP',
            'name' => 'Student Portal Test Institution',
            'slug' => 'student-portal-test',
            'institution_type' => 'university',
            'country' => 'India',
            'status' => 'active',
        ]);

        $this->studentRole = Role::create([
            'code' => 'student',
            'name' => 'Student',
            'status' => 'active',
        ]);
    }

    private function makeStudent(string $email = 'student@example.test'): array
    {
        $user = User::create([
            'account_type' => 'institution',
            'institution_id' => $this->institution->id,
            'name' => 'Test Student',
            'email' => $email,
            'phone' => '9876543210',
            'password' => Hash::make('StrongPass@123'),
            'status' => 'active',
        ]);

        DB::table('user_role_assignments')->insert([
            'institution_id' => $this->institution->id,
            'user_id' => $user->id,
            'role_id' => $this->studentRole->id,
            'academic_unit_id' => null,
            'is_primary' => true,
            'status' => 'active',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $profile = StudentProfile::create([
            'institution_id' => $this->institution->id,
            'user_id' => $user->id,
            'registration_number' => 'STU-0001',
            'enrollment_status' => 'current',
            'nationality' => 'Indian',
            'category' => 'General',
        ]);

        return [$user, $profile];
    }

    public function test_student_can_read_only_their_own_profile(): void
    {
        [$user, $profile] = $this->makeStudent();
        Sanctum::actingAs($user);

        $this->getJson('/api/student-portal/profile')
            ->assertOk()
            ->assertJsonPath('student.id', $profile->id)
            ->assertJsonPath('student.registration_number', 'STU-0001');
    }

    public function test_student_can_update_contact_fields_but_not_official_identity_fields(): void
    {
        [$user, $profile] = $this->makeStudent();
        Sanctum::actingAs($user);

        $this->patchJson('/api/student-portal/profile', [
            'phone' => '9123456789',
            'city' => 'Pune',
            'registration_number' => 'FORGED-REGISTRATION',
            'enrollment_status' => 'graduated',
        ])->assertOk();

        $this->assertDatabaseHas('users', ['id' => $user->id, 'phone' => '9123456789']);
        $this->assertDatabaseHas('student_profiles', [
            'id' => $profile->id,
            'city' => 'Pune',
            'registration_number' => 'STU-0001',
            'enrollment_status' => 'current',
        ]);
    }

    public function test_student_service_requests_are_created_against_authenticated_profile(): void
    {
        [$user, $profile] = $this->makeStudent();
        Sanctum::actingAs($user);

        $this->postJson('/api/student-portal/services/requests', [
            'request_type' => 'grievance',
            'subject' => 'Library access',
            'description' => 'I cannot access the digital library.',
        ])->assertCreated()
            ->assertJsonPath('request.student_profile_id', $profile->id)
            ->assertJsonPath('request.status', 'submitted');

        $this->assertDatabaseHas('student_service_requests', [
            'student_profile_id' => $profile->id,
            'request_type' => 'grievance',
            'status' => 'submitted',
        ]);
    }

    public function test_non_student_institution_user_cannot_use_student_portal(): void
    {
        $user = User::create([
            'account_type' => 'institution',
            'institution_id' => $this->institution->id,
            'name' => 'Staff User',
            'email' => 'staff@example.test',
            'password' => Hash::make('StrongPass@123'),
            'status' => 'active',
        ]);
        $staffRole = Role::create(['code' => 'faculty', 'name' => 'Faculty', 'status' => 'active']);
        DB::table('user_role_assignments')->insert([
            'institution_id' => $this->institution->id,
            'user_id' => $user->id,
            'role_id' => $staffRole->id,
            'academic_unit_id' => null,
            'is_primary' => true,
            'status' => 'active',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        Sanctum::actingAs($user);
        $this->getJson('/api/student-portal/profile')->assertForbidden();
    }
}
