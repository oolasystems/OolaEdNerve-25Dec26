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

class StudentMentoringTest extends TestCase
{
    use RefreshDatabase;

    private Institution $institution;

    private int $adminRoleId;

    private int $facultyRoleId;

    protected function setUp(): void
    {
        parent::setUp();
        $this->institution = Institution::create([
            'code' => 'MENTOR-A', 'name' => 'Mentor A', 'slug' => 'mentor-a',
            'institution_type' => 'university', 'country' => 'India', 'status' => 'active',
        ]);
        $this->adminRoleId = Role::create(['code' => 'institution_admin', 'name' => 'Administrator', 'status' => 'active'])->id;
        $this->facultyRoleId = Role::create(['code' => 'faculty', 'name' => 'Faculty', 'status' => 'active'])->id;
        $this->artisan('db:seed', ['--class' => 'PermissionSeeder']);
    }

    private function makeUser(string $name, bool $admin = false, bool $faculty = false): User
    {
        $user = User::create([
            'account_type' => 'institution', 'institution_id' => $this->institution->id,
            'name' => $name, 'email' => strtolower(str_replace(' ', '.', $name)).'@test.local',
            'password' => Hash::make('StrongPass@123'), 'status' => 'active',
        ]);
        if ($admin || $faculty) {
            DB::table('user_role_assignments')->insert([
                'institution_id' => $this->institution->id, 'user_id' => $user->id,
                'role_id' => $admin ? $this->adminRoleId : $this->facultyRoleId,
                'academic_unit_id' => null, 'is_primary' => true, 'status' => 'active',
                'created_at' => now(), 'updated_at' => now(),
            ]);
        }

        return $user;
    }

    public function test_assignment_and_guardians_are_institution_scoped_and_workload_limited(): void
    {
        $admin = $this->makeUser('Admin', true);
        $mentor = $this->makeUser('Mentor', faculty: true);
        $studentUser = $this->makeUser('Student');
        $student = StudentProfile::create([
            'institution_id' => $this->institution->id, 'user_id' => $studentUser->id, 'enrollment_status' => 'current',
        ]);
        Sanctum::actingAs($admin);

        $this->postJson('/api/mentoring/assignments', [
            'student_profile_id' => $student->id, 'mentor_user_id' => $mentor->id,
            'assignment_type' => 'tg', 'workload_limit' => 1, 'starts_on' => today()->toDateString(),
        ])->assertCreated();

        $secondStudentUser = $this->makeUser('Student Two');
        $secondStudent = StudentProfile::create([
            'institution_id' => $this->institution->id, 'user_id' => $secondStudentUser->id, 'enrollment_status' => 'current',
        ]);
        $this->postJson('/api/mentoring/assignments', [
            'student_profile_id' => $secondStudent->id, 'mentor_user_id' => $mentor->id,
            'assignment_type' => 'tg', 'workload_limit' => 1, 'starts_on' => today()->toDateString(),
        ])->assertUnprocessable();

        $this->postJson("/api/students/{$student->id}/guardians", [
            'name' => 'Parent Name', 'relationship' => 'mother', 'phone' => '9999999999',
            'is_primary' => true, 'contact_consent' => true,
        ])->assertOk()->assertJsonPath('guardian.name', 'Parent Name');

        $this->postJson("/api/students/{$student->id}/mentoring-records", [
            'mentor_user_id' => $mentor->id, 'interaction_type' => 'meeting',
            'occurred_at' => now()->toDateTimeString(), 'subject' => 'First check-in',
            'notes' => 'Discussed academic goals.', 'follow_up_action' => 'Review study plan',
            'follow_up_due_on' => today()->addWeek()->toDateString(),
        ])->assertCreated()->assertJsonPath('record.visibility', 'staff');

        $this->getJson("/api/students/{$student->id}/mentoring-records")
            ->assertOk()->assertJsonFragment(['subject' => 'First check-in']);

        Sanctum::actingAs($mentor);
        $this->assertTrue($mentor->hasPermission('mentoring.view'));
        $this->getJson('/api/mentoring/options')->assertOk()
            ->assertJsonCount(1, 'students')->assertJsonPath('students.0.id', $student->id);
        $this->getJson('/api/mentoring/assignments')->assertOk()->assertJsonCount(1, 'assignments');
        $this->getJson('/api/mentoring/reports')->assertOk()->assertJsonCount(1, 'assignments');
    }

    public function test_mentoring_routes_reject_non_institution_and_cross_tenant_student_ids(): void
    {
        $admin = $this->makeUser('Admin', true);
        $foreign = Institution::create([
            'code' => 'MENTOR-B', 'name' => 'Mentor B', 'slug' => 'mentor-b',
            'institution_type' => 'university', 'country' => 'India', 'status' => 'active',
        ]);
        $foreignUser = User::create([
            'account_type' => 'institution', 'institution_id' => $foreign->id,
            'name' => 'Foreign Student', 'email' => 'foreign.student@test.local',
            'password' => Hash::make('StrongPass@123'), 'status' => 'active',
        ]);
        $foreignStudent = StudentProfile::create([
            'institution_id' => $foreign->id, 'user_id' => $foreignUser->id, 'enrollment_status' => 'current',
        ]);
        Sanctum::actingAs($admin);
        $this->getJson("/api/students/{$foreignStudent->id}/guardians")->assertNotFound();
    }
}
