<?php

namespace Tests\Feature;

use App\Models\AcademicSession;
use App\Models\AcademicUnit;
use App\Models\Institution;
use App\Models\Programme;
use App\Models\ProgrammeSubject;
use App\Models\Role;
use App\Models\StudentEnrolment;
use App\Models\StudentProfile;
use App\Models\Subject;
use App\Models\User;
use Database\Seeders\AcademicUnitSeeder;
use Database\Seeders\InstitutionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\StudentSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AcademicCoreTest extends TestCase
{
    use RefreshDatabase;

    private const PASSWORD = 'StrongPass@123';

    private Institution $institutionA;

    private Institution $institutionB;

    private int $roleAdminId;

    protected function setUp(): void
    {
        parent::setUp();

        $this->institutionA = Institution::create([
            'code' => 'ACSA',
            'name' => 'Academic Institution A',
            'slug' => 'acsa',
            'institution_type' => 'university',
            'country' => 'India',
            'status' => 'active',
        ]);

        $this->institutionB = Institution::create([
            'code' => 'ACSB',
            'name' => 'Academic Institution B',
            'slug' => 'acsb',
            'institution_type' => 'university',
            'country' => 'India',
            'status' => 'active',
        ]);

        $this->roleAdminId = Role::create([
            'code' => 'institution_admin',
            'name' => 'Institution Admin',
            'status' => 'active',
        ])->id;

        Role::create([
            'code' => 'faculty',
            'name' => 'Faculty',
            'status' => 'active',
        ]);
        Role::create([
            'code' => 'examination_officer',
            'name' => 'Examination Officer',
            'status' => 'active',
        ]);
        $this->artisan('db:seed', ['--class' => 'PermissionSeeder']);
    }

    private function makeInstitutionUser(string $email, Institution $institution, bool $isAdmin = true): User
    {
        $user = User::create([
            'account_type' => 'institution',
            'institution_id' => $institution->id,
            'name' => $email,
            'email' => $email,
            'password' => Hash::make(self::PASSWORD),
            'status' => 'active',
        ]);

        \DB::table('user_role_assignments')->insert([
            'institution_id' => $institution->id,
            'user_id' => $user->id,
            'role_id' => $isAdmin
                ? $this->roleAdminId
                : Role::where('code', 'faculty')->value('id'),
            'academic_unit_id' => null,
            'is_primary' => true,
            'status' => 'active',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return $user;
    }

    public function test_institution_admin_can_create_and_read_academic_sessions(): void
    {
        Sanctum::actingAs($this->makeInstitutionUser('admin.a.test', $this->institutionA));

        $response = $this->postJson('/api/academic-sessions', [
            'code' => '2026-27',
            'name' => '2026-27 Session',
            'start_date' => '2026-07-01',
            'end_date' => '2027-06-30',
            'is_active' => true,
        ]);

        $response->assertCreated();
        $this->assertDatabaseHas('academic_sessions', ['code' => '2026-27']);
        $this->getJson('/api/academic-sessions')->assertOk()->assertJsonFragment(['code' => '2026-27']);
    }

    public function test_session_activation_is_exclusive(): void
    {
        $admin = $this->makeInstitutionUser('admin.a.test', $this->institutionA);
        AcademicSession::create([
            'institution_id' => $this->institutionA->id,
            'code' => 'S-OLD',
            'name' => 'Old Session',
            'start_date' => '2025-07-01',
            'end_date' => '2026-06-30',
            'is_active' => true,
            'status' => 'active',
        ]);

        Sanctum::actingAs($admin);

        $this->postJson('/api/academic-sessions', [
            'code' => 'S-NEW',
            'name' => 'New Session',
            'start_date' => '2026-07-01',
            'end_date' => '2027-06-30',
            'is_active' => true,
        ])->assertCreated();

        $this->assertDatabaseHas('academic_sessions', ['code' => 'S-NEW', 'is_active' => 1]);
        $this->assertDatabaseHas('academic_sessions', ['code' => 'S-OLD', 'is_active' => 0]);
    }

    public function test_create_programme_subject_and_map_subject(): void
    {
        $admin = $this->makeInstitutionUser('admin.a.test', $this->institutionA);
        Sanctum::actingAs($admin);

        $subjectResponse = $this->postJson('/api/subjects', [
            'code' => 'CS401',
            'name' => 'Compiler Design',
            'credits' => 4,
            'subject_type' => 'theory',
        ]);
        $subjectResponse->assertCreated();
        $subjectId = $subjectResponse->json('subject.id');

        $programmeResponse = $this->postJson('/api/programmes', [
            'code' => 'MCA',
            'name' => 'Master of Computer Applications',
            'level' => 'PG',
            'duration_semesters' => 4,
        ]);
        $programmeResponse->assertCreated();
        $programmeId = $programmeResponse->json('programme.id');

        $mapResponse = $this->postJson('/api/programme-subjects', [
            'programme_id' => $programmeId,
            'subject_id' => $subjectId,
            'semester' => 1,
        ]);
        $mapResponse->assertCreated();

        $this->getJson("/api/programmes/{$programmeId}/subjects")
            ->assertOk()
            ->assertJsonFragment(['code' => 'CS401']);
    }

    public function test_duplicate_subject_code_is_rejected(): void
    {
        Sanctum::actingAs($this->makeInstitutionUser('admin.a.test', $this->institutionA));

        $payload = ['code' => 'CS401', 'name' => 'First', 'credits' => 3];
        $this->postJson('/api/subjects', $payload)->assertCreated();
        $this->postJson('/api/subjects', $payload)->assertStatus(422);
    }

    public function test_data_is_isolated_between_institutions(): void
    {
        $adminA = $this->makeInstitutionUser('admin.a.test', $this->institutionA);
        $adminB = $this->makeInstitutionUser('admin.b.test', $this->institutionB);

        Sanctum::actingAs($adminA);
        $this->postJson('/api/subjects', ['code' => 'CS401', 'name' => 'A Secret'])->assertCreated();

        Sanctum::actingAs($adminB);
        $this->getJson('/api/subjects')
            ->assertOk()
            ->assertJsonMissing(['code' => 'CS401']);

        // 404 semantics for cross-institution object access
        $subject = Subject::where('code', 'CS401')->first();
        $this->putJson("/api/subjects/{$subject->id}", ['name' => 'Hijacked'])->assertNotFound();
    }

    public function test_faculty_can_read_but_not_write(): void
    {
        $faculty = $this->makeInstitutionUser('faculty.a.test', $this->institutionA, isAdmin: false);
        Subject::create([
            'institution_id' => $this->institutionA->id,
            'code' => 'CS401',
            'name' => 'Readable',
            'credits' => 3,
            'subject_type' => 'theory',
            'status' => 'active',
        ]);

        Sanctum::actingAs($faculty);
        $this->getJson('/api/subjects')->assertOk();
        $this->postJson('/api/programmes', [
            'code' => 'MBA',
            'name' => 'MBA',
            'level' => 'PG',
            'duration_semesters' => 4,
        ])->assertForbidden();
    }

    public function test_faculty_can_read_programmes_and_subjects_only_in_assigned_unit(): void
    {
        $assignedUnit = AcademicUnit::create([
            'institution_id' => $this->institutionA->id,
            'unit_type' => 'department',
            'code' => 'CSE',
            'name' => 'Computer Science',
            'status' => 'active',
        ]);
        $otherUnit = AcademicUnit::create([
            'institution_id' => $this->institutionA->id,
            'unit_type' => 'department',
            'code' => 'ECE',
            'name' => 'Electronics',
            'status' => 'active',
        ]);

        $faculty = $this->makeInstitutionUser('faculty.scoped.test', $this->institutionA, isAdmin: false);
        \DB::table('user_role_assignments')
            ->where('user_id', $faculty->id)
            ->where('institution_id', $this->institutionA->id)
            ->update(['academic_unit_id' => $assignedUnit->id]);

        $assignedProgramme = Programme::create([
            'institution_id' => $this->institutionA->id,
            'academic_unit_id' => $assignedUnit->id,
            'code' => 'BTCSE',
            'name' => 'B.Tech Computer Science',
            'level' => 'UG',
            'duration_semesters' => 8,
            'status' => 'active',
        ]);
        $unassignedProgramme = Programme::create([
            'institution_id' => $this->institutionA->id,
            'academic_unit_id' => $otherUnit->id,
            'code' => 'BTECE',
            'name' => 'B.Tech Electronics',
            'level' => 'UG',
            'duration_semesters' => 8,
            'status' => 'active',
        ]);
        Subject::create([
            'institution_id' => $this->institutionA->id,
            'academic_unit_id' => $assignedUnit->id,
            'code' => 'CS101',
            'name' => 'Computer Science',
            'credits' => 3,
            'subject_type' => 'theory',
            'status' => 'active',
        ]);
        Subject::create([
            'institution_id' => $this->institutionA->id,
            'academic_unit_id' => $otherUnit->id,
            'code' => 'EC101',
            'name' => 'Electronics',
            'credits' => 3,
            'subject_type' => 'theory',
            'status' => 'active',
        ]);

        Sanctum::actingAs($faculty);

        $this->getJson('/api/timetable/programmes')
            ->assertOk()
            ->assertJsonCount(1, 'programmes')
            ->assertJsonFragment(['code' => 'BTCSE'])
            ->assertJsonMissing(['code' => 'BTECE']);
        $this->getJson('/api/programmes')->assertForbidden();
        $this->getJson('/api/subjects')
            ->assertOk()
            ->assertJsonCount(1, 'subjects')
            ->assertJsonFragment(['code' => 'CS101'])
            ->assertJsonMissing(['code' => 'EC101']);
        $this->getJson('/api/examinations/reference-data')
            ->assertOk()
            ->assertJsonCount(1, 'programmes')
            ->assertJsonFragment(['code' => 'BTCSE'])
            ->assertJsonMissing(['code' => 'BTECE'])
            ->assertJsonCount(0, 'academic_sessions')
            ->assertJsonCount(1, 'subjects')
            ->assertJsonFragment(['code' => 'CS101'])
            ->assertJsonMissing(['code' => 'EC101']);
        $this->getJson("/api/programmes/{$unassignedProgramme->id}/subjects")
            ->assertForbidden();
        $this->getJson('/api/academic-sessions')->assertForbidden();
        $this->postJson('/api/programmes', [
            'code' => 'MBA',
            'name' => 'MBA',
            'level' => 'PG',
            'duration_semesters' => 4,
        ])->assertForbidden();
    }

    public function test_demo_user_seeder_is_disabled_by_default(): void
    {
        Config::set('seeding.seed_users', false);

        $this->seed(UserSeeder::class);

        $this->assertDatabaseMissing('users', [
            'email' => 'platform.admin@ednerve.test',
        ]);
        $this->assertDatabaseMissing('users', [
            'email' => 'irshad_ahmad@hotmail.com',
        ]);
    }

    public function test_examination_officer_can_read_reference_academics_but_not_manage_them(): void
    {
        $officer = User::create([
            'account_type' => 'institution',
            'institution_id' => $this->institutionA->id,
            'name' => 'Examination Officer',
            'email' => 'exam.officer.acsa.test',
            'password' => Hash::make(self::PASSWORD),
            'status' => 'active',
        ]);
        \DB::table('user_role_assignments')->insert([
            'institution_id' => $this->institutionA->id,
            'user_id' => $officer->id,
            'role_id' => Role::where('code', 'examination_officer')->value('id'),
            'academic_unit_id' => null,
            'is_primary' => true,
            'status' => 'active',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        Sanctum::actingAs($officer);

        $this->getJson('/api/examinations/reference-data')
            ->assertOk()
            ->assertJsonStructure(['programmes', 'academic_sessions', 'subjects']);
        $this->getJson('/api/programmes')->assertForbidden();
        $this->getJson('/api/academic-sessions')->assertForbidden();
        $this->postJson('/api/programmes', [
            'code' => 'MBA',
            'name' => 'MBA',
            'level' => 'PG',
            'duration_semesters' => 4,
        ])->assertForbidden();
    }

    public function test_jspm_student_test_seeders_preserve_existing_user_profile_and_enrolment(): void
    {
        $this->seed(InstitutionSeeder::class);
        $this->seed(RoleSeeder::class);
        $this->seed(AcademicUnitSeeder::class);

        $jspm = Institution::where('code', 'JSPM')->firstOrFail();
        $existingPassword = 'ExistingStudentPassword@456';
        $student = User::create([
            'account_type' => 'institution',
            'institution_id' => $jspm->id,
            'name' => 'Existing Student Identity',
            'email' => 'irshad_ahmad@hotmail.com',
            'password' => Hash::make($existingPassword),
            'status' => 'active',
        ]);
        Config::set('seeding.seed_users', true);
        Config::set('seeding.default_password', 'DemoOnlyPassword@456');

        $this->seed(UserSeeder::class);

        $this->assertTrue(Hash::check($existingPassword, $student->fresh()->password));
        $this->assertSame('Existing Student Identity', $student->fresh()->name);
        $this->assertTrue($student->fresh()->hasRole('student'));

        $unit = AcademicUnit::where('institution_id', $jspm->id)->where('code', 'DOCSE')->firstOrFail();
        $programme = Programme::create([
            'institution_id' => $jspm->id,
            'academic_unit_id' => $unit->id,
            'code' => 'BTCSE',
            'name' => 'B.Tech CSE',
            'level' => 'UG',
            'duration_semesters' => 8,
            'status' => 'active',
        ]);
        $session = AcademicSession::create([
            'institution_id' => $jspm->id,
            'code' => '2026-27',
            'name' => '2026-27',
            'start_date' => '2026-08-01',
            'end_date' => '2027-07-31',
            'is_active' => true,
            'status' => 'active',
        ]);
        $profile = StudentProfile::create([
            'institution_id' => $jspm->id,
            'user_id' => $student->id,
            'application_number' => 'JSPM-APP-IRSHAD',
            'registration_number' => 'JSPM-REG-IRSHAD',
            'programme_id' => $programme->id,
            'academic_session_id' => $session->id,
            'enrollment_status' => 'current',
        ]);
        StudentEnrolment::create([
            'institution_id' => $jspm->id,
            'student_profile_id' => $profile->id,
            'programme_id' => $programme->id,
            'academic_session_id' => $session->id,
            'academic_unit_id' => $unit->id,
            'enrolment_number' => 'JSPM-ENR-IRSHAD',
            'status' => 'active',
        ]);

        $this->seed(StudentSeeder::class);

        $this->assertSame(1, StudentProfile::where('institution_id', $jspm->id)
            ->where('user_id', $student->id)->count());
        $this->assertSame('JSPM-REG-IRSHAD', $profile->fresh()->registration_number);
        $this->assertSame(1, StudentEnrolment::where('student_profile_id', $profile->id)->count());
    }

    public function test_programme_subject_mapping_can_be_removed_and_recreated(): void
    {
        $admin = $this->makeInstitutionUser('admin.a.test', $this->institutionA);
        Sanctum::actingAs($admin);

        $subject = Subject::create([
            'institution_id' => $this->institutionA->id,
            'code' => 'CS401',
            'name' => 'Compiler Design',
            'credits' => 4,
            'subject_type' => 'theory',
            'status' => 'active',
        ]);

        $programme = Programme::create([
            'institution_id' => $this->institutionA->id,
            'code' => 'MCA',
            'name' => 'Master of Computer Applications',
            'level' => 'PG',
            'duration_semesters' => 4,
            'status' => 'active',
        ]);

        $this->postJson('/api/programme-subjects', [
            'programme_id' => $programme->id,
            'subject_id' => $subject->id,
            'semester' => 1,
        ])->assertCreated();

        $mapping = ProgrammeSubject::where('programme_id', $programme->id)->first();
        $this->deleteJson("/api/programme-subjects/{$mapping->id}")->assertOk();

        $this->assertDatabaseMissing('programme_subjects', ['id' => $mapping->id]);

        // Subject no longer mapped; programme can proceed to new semester mapping.
        $this->getJson("/api/programmes/{$programme->id}/subjects")
            ->assertOk()
            ->assertJsonCount(0, 'subjects');
    }

    public function test_curriculum_mapping_accepts_and_returns_entry_and_assessment_details(): void
    {
        $admin = $this->makeInstitutionUser('curriculum.admin.test', $this->institutionA);
        Sanctum::actingAs($admin);

        $subject = Subject::create([
            'institution_id' => $this->institutionA->id,
            'code' => 'CSL301',
            'name' => 'Data Structures Laboratory',
            'credits' => 1.5,
            'subject_type' => 'practical',
            'status' => 'active',
        ]);
        $programme = Programme::create([
            'institution_id' => $this->institutionA->id,
            'code' => 'BTECH-CSE',
            'name' => 'B.Tech Computer Science',
            'level' => 'UG',
            'duration_semesters' => 8,
            'status' => 'active',
        ]);

        $this->postJson('/api/programme-subjects', [
            'programme_id' => $programme->id,
            'subject_id' => $subject->id,
            'semester' => 3,
            'entry_type' => 'lateral_entry',
            'curriculum_code' => 'JSPM-2026',
            'lecture_hours' => 0,
            'tutorial_hours' => 0,
            'practical_hours' => 4,
            'experiential_hours' => 1,
            'theory_marks' => 0,
            'practical_marks' => 50,
            'oral_marks' => 25,
            'duration_weeks' => 4.5,
            'credit_override' => 1.5,
            'requirement_type' => 'core',
        ])->assertCreated()
            ->assertJsonPath('assignment.entry_type', 'lateral_entry')
            ->assertJsonPath('assignment.curriculum_code', 'JSPM-2026')
            ->assertJsonPath('assignment.practical_hours', 4);

        $this->getJson("/api/programmes/{$programme->id}/subjects?entry_type=lateral_entry&curriculum_code=JSPM-2026&semester=3")
            ->assertOk()
            ->assertJsonCount(1, 'subjects')
            ->assertJsonPath('subjects.0.experiential_hours', 1)
            ->assertJsonPath('subjects.0.oral_marks', '25.00');

        $this->getJson("/api/programmes/{$programme->id}/subjects?entry_type=regular")
            ->assertOk()
            ->assertJsonCount(0, 'subjects');
    }

    public function test_subject_component_api_accepts_experiential_kind_and_fractional_credits(): void
    {
        $admin = $this->makeInstitutionUser('component.admin.test', $this->institutionA);
        Sanctum::actingAs($admin);

        $subject = Subject::create([
            'institution_id' => $this->institutionA->id,
            'code' => 'CSEXP01',
            'name' => 'Field Experience',
            'credits' => 1.5,
            'subject_type' => 'practical',
            'status' => 'active',
        ]);

        $this->postJson("/api/subjects/{$subject->id}/components", [
            'kind' => 'experiential',
            'credits' => 0.5,
            'hours_per_week' => 2,
            'max_marks' => 25,
        ])->assertCreated()
            ->assertJsonPath('component.kind', 'experiential')
            ->assertJsonPath('component.credits', '0.5');
    }

    public function test_curriculum_pdf_preview_uses_server_side_nvidia_and_returns_structured_rows(): void
    {
        $admin = $this->makeInstitutionUser('curriculum.ai.admin.test', $this->institutionA);
        Sanctum::actingAs($admin);

        Config::set('services.nvidia.api_key', 'test-nvidia-key');
        Config::set('services.nvidia.base_url', 'https://integrate.api.nvidia.com/v1');
        Config::set('services.nvidia.model', 'nvidia/nemotron-3.5-super-vl-120b-a12b');
        Config::set('services.nvidia.timeout', 30);
        Config::set('services.nvidia.max_retries', 0);

        Http::fake([
            'https://integrate.api.nvidia.com/v1/chat/completions' => Http::response([
                'choices' => [[
                    'message' => ['content' => json_encode([
                        'programme_name' => 'Master of Computer Applications',
                        'programme_code' => 'MCA',
                        'study_year' => 1,
                        'curriculum_code' => 'DEFAULT',
                        'entry_type' => 'regular',
                        'semesters' => [[
                            'semester' => 1,
                            'courses' => [[
                                'course_code' => 'MCA101',
                                'course_name' => 'Programming Fundamentals',
                                'course_type' => 'theory',
                                'credits' => 4,
                                'lecture_hours' => 4,
                                'tutorial_hours' => 0,
                                'practical_hours' => 0,
                                'experiential_hours' => 0,
                                'theory_marks' => 70,
                                'practical_marks' => null,
                                'oral_marks' => null,
                                'duration_weeks' => null,
                            ]],
                        ]],
                    ])],
                ]],
            ], 200),
        ]);

        $this->postJson('/api/curriculum-pdf/preview', [
            'extracted_text' => str_repeat('Semester 1 MCA101 Programming Fundamentals 4 credits. ', 4),
        ])->assertOk()
            ->assertJsonPath('data.programme_code', 'MCA')
            ->assertJsonPath('data.semesters.0.courses.0.course_code', 'MCA101');

        Http::assertSent(function ($request) {
            return $request->url() === 'https://integrate.api.nvidia.com/v1/chat/completions'
                && $request->hasHeader('Authorization', 'Bearer test-nvidia-key')
                && $request['model'] === 'nvidia/nemotron-3.5-super-vl-120b-a12b'
                && $request['stream'] === false
                && $request['chat_template_kwargs']['enable_thinking'] === false;
        });
    }

    public function test_curriculum_pdf_commit_skips_an_existing_semester_mapping_under_another_curriculum(): void
    {
        $admin = $this->makeInstitutionUser('curriculum.commit.admin@test', $this->institutionA);
        Sanctum::actingAs($admin);

        $programme = Programme::create([
            'institution_id' => $this->institutionA->id,
            'code' => 'BTECH-PDF',
            'name' => 'B.Tech PDF Import',
            'level' => 'UG',
            'duration_semesters' => 8,
            'status' => 'active',
        ]);
        $subject = Subject::create([
            'institution_id' => $this->institutionA->id,
            'code' => 'PDF-S1',
            'name' => 'Engineering Graphics',
            'credits' => 3,
            'subject_type' => 'theory',
            'status' => 'active',
        ]);

        // The existing row carries a different curriculum code but the database
        // still treats programme + subject + semester as unique.
        ProgrammeSubject::create([
            'institution_id' => $this->institutionA->id,
            'programme_id' => $programme->id,
            'subject_id' => $subject->id,
            'semester' => 1,
            'entry_type' => 'regular',
            'curriculum_code' => 'DEFAULT',
            'requirement_type' => 'core',
            'status' => 'active',
        ]);

        $this->postJson('/api/curriculum-pdf/commit', [
            'programme_ids' => [$programme->id],
            'study_year' => 1,
            'curriculum_code' => 'GROUP_A',
            'entry_type' => 'regular',
            'courses' => [[
                'semester' => 1,
                'course_code' => $subject->code,
                'course_name' => $subject->name,
                'subject_id' => $subject->id,
                'create_subject' => false,
            ]],
        ])->assertOk()
            ->assertJsonPath('data.subjects_created', 0)
            ->assertJsonPath('data.mappings_created', 0)
            ->assertJsonPath('data.existing_mappings_skipped', 1);

        $this->assertDatabaseCount('programme_subjects', 1);
        $this->assertDatabaseHas('programme_subjects', [
            'id' => ProgrammeSubject::where('programme_id', $programme->id)->value('id'),
            'curriculum_code' => 'DEFAULT',
        ]);
    }

    public function test_curriculum_pdf_commit_maps_the_same_subject_in_a_different_semester(): void
    {
        $admin = $this->makeInstitutionUser('curriculum.commit.semester@test', $this->institutionA);
        Sanctum::actingAs($admin);

        $programme = Programme::create([
            'institution_id' => $this->institutionA->id,
            'code' => 'BTECH-PDF',
            'name' => 'B.Tech PDF Import',
            'level' => 'UG',
            'duration_semesters' => 8,
            'status' => 'active',
        ]);
        $subject = Subject::create([
            'institution_id' => $this->institutionA->id,
            'code' => 'PDF-S2',
            'name' => 'Engineering Graphics',
            'credits' => 3,
            'subject_type' => 'theory',
            'status' => 'active',
        ]);
        ProgrammeSubject::create([
            'institution_id' => $this->institutionA->id,
            'programme_id' => $programme->id,
            'subject_id' => $subject->id,
            'semester' => 1,
            'entry_type' => 'regular',
            'curriculum_code' => 'DEFAULT',
            'requirement_type' => 'core',
            'status' => 'active',
        ]);

        $this->postJson('/api/curriculum-pdf/commit', [
            'programme_ids' => [$programme->id],
            'study_year' => 1,
            'curriculum_code' => 'DEFAULT',
            'entry_type' => 'regular',
            'courses' => [[
                'semester' => 2,
                'course_code' => $subject->code,
                'course_name' => $subject->name,
                'subject_id' => $subject->id,
                'create_subject' => false,
            ]],
        ])->assertOk()
            ->assertJsonPath('data.mappings_created', 1)
            ->assertJsonPath('data.existing_mappings_skipped', 0);

        $this->assertDatabaseCount('programme_subjects', 2);
        $this->assertDatabaseHas('programme_subjects', [
            'programme_id' => $programme->id,
            'subject_id' => $subject->id,
            'semester' => 2,
        ]);
    }

    public function test_manual_mapping_returns_validation_error_for_the_database_semester_unique_key(): void
    {
        Sanctum::actingAs($this->makeInstitutionUser('mapping.unique.admin@test', $this->institutionA));

        $programme = Programme::create([
            'institution_id' => $this->institutionA->id,
            'code' => 'BTECH-MAP',
            'name' => 'B.Tech Mapping',
            'level' => 'UG',
            'duration_semesters' => 8,
            'status' => 'active',
        ]);
        $subject = Subject::create([
            'institution_id' => $this->institutionA->id,
            'code' => 'MAP101',
            'name' => 'Mapping Subject',
            'credits' => 3,
            'subject_type' => 'theory',
            'status' => 'active',
        ]);
        ProgrammeSubject::create([
            'institution_id' => $this->institutionA->id,
            'programme_id' => $programme->id,
            'subject_id' => $subject->id,
            'semester' => 1,
            'entry_type' => 'regular',
            'curriculum_code' => 'DEFAULT',
            'requirement_type' => 'core',
            'status' => 'active',
        ]);

        $this->postJson('/api/programme-subjects', [
            'programme_id' => $programme->id,
            'subject_id' => $subject->id,
            'semester' => 1,
            'entry_type' => 'regular',
            'curriculum_code' => 'GROUP_A',
        ])->assertStatus(422);

        $this->assertDatabaseCount('programme_subjects', 1);
    }

    public function test_lesson_plan_update_rejects_empty_status_instead_of_failing(): void
    {
        Sanctum::actingAs($this->makeInstitutionUser('lesson.admin@test', $this->institutionA));

        $subject = Subject::create([
            'institution_id' => $this->institutionA->id,
            'code' => 'LP101',
            'name' => 'Lesson Plan Subject',
            'credits' => 3,
            'subject_type' => 'theory',
            'status' => 'active',
        ]);

        $created = $this->postJson('/api/lesson-plans', [
            'subject_id' => $subject->id,
            'topic' => 'Regression topic',
            'status' => 'planned',
        ])->assertCreated();

        $id = (int) $created->json('entry.id');

        $this->patchJson("/api/lesson-plans/{$id}", ['status' => ''])
            ->assertStatus(422);

        $this->assertDatabaseHas('lesson_plan_entries', [
            'id' => $id,
            'status' => 'planned',
        ]);
    }
}
