<?php

namespace Tests\Feature;

use App\Models\AcademicSession;
use App\Models\Exam;
use App\Models\Institution;
use App\Models\Programme;
use App\Models\Result;
use App\Models\Role;
use App\Models\StudentProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class StudentAcademicRecordsTest extends TestCase
{
    use RefreshDatabase;

    private Institution $institutionA;

    private Institution $institutionB;

    private int $adminRoleId;

    protected function setUp(): void
    {
        parent::setUp();

        $this->institutionA = $this->makeInstitution('S360A', 'Student 360 Institution A');
        $this->institutionB = $this->makeInstitution('S360B', 'Student 360 Institution B');

        $this->adminRoleId = Role::create([
            'code' => 'institution_admin',
            'name' => 'Institution Administrator',
            'status' => 'active',
        ])->id;
        $this->artisan('db:seed', ['--class' => 'PermissionSeeder']);
    }

    private function makeInstitution(string $code, string $name): Institution
    {
        return Institution::create([
            'code' => $code,
            'name' => $name,
            'slug' => strtolower($code),
            'institution_type' => 'university',
            'country' => 'India',
            'status' => 'active',
        ]);
    }

    private function makeUser(Institution $institution, string $email, bool $admin = false): User
    {
        $user = User::create([
            'account_type' => 'institution',
            'institution_id' => $institution->id,
            'name' => ucfirst(strstr($email, '@', true) ?: 'Test User'),
            'email' => $email,
            'password' => Hash::make('StrongPass@123'),
            'status' => 'active',
        ]);

        if ($admin) {
            DB::table('user_role_assignments')->insert([
                'institution_id' => $institution->id,
                'user_id' => $user->id,
                'role_id' => $this->adminRoleId,
                'academic_unit_id' => null,
                'is_primary' => true,
                'status' => 'active',
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        return $user;
    }

    private function makeStudent(Institution $institution, string $applicationNumber): StudentProfile
    {
        $studentUser = $this->makeUser(
            $institution,
            strtolower($applicationNumber).'@student.test'
        );

        return StudentProfile::create([
            'institution_id' => $institution->id,
            'user_id' => $studentUser->id,
            'application_number' => $applicationNumber,
            'enrollment_status' => 'current',
        ]);
    }

    public function test_student_search_never_bypasses_institution_scope_through_application_number_or(): void
    {
        $admin = $this->makeUser($this->institutionA, 'admin.a@student360.test', true);
        $this->makeStudent($this->institutionB, 'SECRET-B-APP-001');

        Sanctum::actingAs($admin);

        $this->getJson('/api/students?q=SECRET-B-APP-001')
            ->assertOk()
            ->assertJsonPath('total', 0)
            ->assertJsonMissing(['application_number' => 'SECRET-B-APP-001']);
    }

    public function test_student_360_returns_scoped_profile_and_academic_sections(): void
    {
        $admin = $this->makeUser($this->institutionA, 'admin.b@student360.test', true);
        $student = $this->makeStudent($this->institutionA, 'S360-APP-001');
        Sanctum::actingAs($admin);

        $this->getJson("/api/students/{$student->id}/academic-records")
            ->assertOk()
            ->assertJsonPath('student.application_number', 'S360-APP-001')
            ->assertJsonPath('academic.registrations', [])
            ->assertJsonPath('attendance.summary.total_classes', 0)
            ->assertJsonPath('examinations.published_results', [])
            ->assertJsonPath('gpa.available', false)
            ->assertJsonPath('gpa.cgpa', null);
    }

    public function test_student_360_cannot_read_another_institutions_student(): void
    {
        $admin = $this->makeUser($this->institutionA, 'admin.c@student360.test', true);
        $foreignStudent = $this->makeStudent($this->institutionB, 'FOREIGN-APP-001');
        Sanctum::actingAs($admin);

        $this->getJson("/api/students/{$foreignStudent->id}/academic-records")
            ->assertNotFound();
    }

    public function test_faculty_cannot_read_complete_student_360_record(): void
    {
        $facultyRole = Role::create([
            'code' => 'faculty',
            'name' => 'Faculty',
            'status' => 'active',
        ]);

        $faculty = $this->makeUser($this->institutionA, 'faculty@student360.test');
        DB::table('user_role_assignments')->insert([
            'institution_id' => $this->institutionA->id,
            'user_id' => $faculty->id,
            'role_id' => $facultyRole->id,
            'academic_unit_id' => null,
            'is_primary' => true,
            'status' => 'active',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $student = $this->makeStudent($this->institutionA, 'PRIVATE-APP-001');
        Sanctum::actingAs($faculty);

        $this->getJson("/api/students/{$student->id}/academic-records")
            ->assertForbidden();
    }

    public function test_student_profile_mutation_is_tenant_scoped_and_audits_field_names_without_sensitive_values(): void
    {
        $admin = $this->makeUser($this->institutionA, 'profile.audit@student360.test', true);
        $student = $this->makeStudent($this->institutionA, 'AUDIT-APP-001');
        Sanctum::actingAs($admin);

        $this->putJson("/api/students/{$student->id}", [
            'father_name' => 'Private Person',
            'address_line' => 'Sensitive street address',
        ])->assertOk();

        $event = DB::table('audit_logs')->where('event', 'student_profile.updated')->latest('id')->first();
        $this->assertNotNull($event);
        $this->assertSame($this->institutionA->id, (int) $event->institution_id);
        $this->assertStringNotContainsString('Private Person', (string) $event->new_values);
        $this->assertStringNotContainsString('Sensitive street address', (string) $event->new_values);
        $this->assertStringContainsString('father_name', (string) $event->new_values);

        $this->patchJson("/api/students/{$student->id}/status", [
            'enrollment_status' => 'leave',
            'remarks' => 'Approved leave of absence.',
        ])->assertOk()->assertJsonPath('student.enrollment_status', 'leave');
        $this->assertDatabaseHas('audit_logs', [
            'institution_id' => $this->institutionA->id,
            'event' => 'student_profile.status_changed',
            'subject_id' => $student->id,
        ]);
    }

    public function test_sgpa_and_cgpa_use_latest_published_subject_result_and_credit_weighting(): void
    {
        $admin = $this->makeUser($this->institutionA, 'gpa.admin@student360.test', true);
        $student = $this->makeStudent($this->institutionA, 'GPA-APP-001');
        $session = AcademicSession::create([
            'institution_id' => $this->institutionA->id, 'code' => 'GPA-26', 'name' => 'GPA Session',
            'start_date' => '2026-07-01', 'end_date' => '2027-06-30', 'is_active' => true, 'status' => 'active',
        ]);
        $programme = Programme::create([
            'institution_id' => $this->institutionA->id, 'code' => 'GPA-P', 'name' => 'GPA Programme',
            'level' => 'UG', 'duration_semesters' => 6, 'status' => 'active',
        ]);
        $makeExam = function (string $kind, string $title, int $semester) use ($session, $programme): Exam {
            return Exam::create([
                'institution_id' => $this->institutionA->id, 'title' => $title, 'kind' => $kind,
                'academic_session_id' => $session->id, 'programme_id' => $programme->id, 'semester' => $semester,
                'section' => 'A', 'status' => 'published', 'published_at' => now(),
            ]);
        };
        $old = $makeExam('end_sem', 'Original results', 1);
        $supplementary = $makeExam('supplementary', 'Supplementary results', 1);
        $makeExam('mid_sem', 'Mid-semester excluded', 1);

        $makeResult = function (Exam $exam, array $subjects, string $computedAt) use ($student): void {
            Result::create([
                'institution_id' => $student->institution_id, 'exam_id' => $exam->id, 'student_profile_id' => $student->id,
                'total_obtained' => 80, 'total_max' => 100, 'percentage' => 80, 'grade' => 'A',
                'result_status' => 'pass', 'breakdown' => ['subjects' => $subjects], 'computed_at' => $computedAt,
            ]);
        };
        $makeResult($old, [
            ['subject_id' => 1, 'code' => 'S1', 'name' => 'Subject 1', 'credits' => 3, 'grade' => 'B', 'grade_points' => 2, 'pass' => true],
            ['subject_id' => 2, 'code' => 'S2', 'name' => 'Subject 2', 'credits' => 2, 'grade' => 'B', 'grade_points' => 3, 'pass' => true],
        ], '2026-11-01 00:00:00');
        $makeResult($supplementary, [
            ['subject_id' => 1, 'code' => 'S1', 'name' => 'Subject 1', 'credits' => 3, 'grade' => 'C', 'grade_points' => 4, 'pass' => true],
        ], '2026-12-01 00:00:00');
        $excluded = $makeExam('mid_sem', 'Mid-semester excluded', 1);
        $makeResult($excluded, [
            ['subject_id' => 3, 'code' => 'S3', 'name' => 'Subject 3', 'credits' => 10, 'grade' => 'A', 'grade_points' => 10, 'pass' => true],
        ], '2026-12-15 00:00:00');

        Sanctum::actingAs($admin);
        $this->getJson("/api/students/{$student->id}/academic-records")
            ->assertOk()
            ->assertJsonPath('gpa.cgpa', 3.6)
            ->assertJsonPath('gpa.total_credits', 5)
            ->assertJsonPath('gpa.semesters.0.sgpa', 3.6)
            ->assertJsonPath('gpa.semesters.0.subjects.0.grade_points', 4);
    }
}
