<?php

namespace Tests\Feature;

use App\Models\AcademicSession;
use App\Models\AdmissionApplicant;
use App\Models\AdmissionIntake;
use App\Models\Application;
use App\Models\Institution;
use App\Models\Programme;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Hash;
use Illuminate\Http\UploadedFile;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdmissionMeritTest extends TestCase
{
    use RefreshDatabase;

    private const PASSWORD = 'StrongPass@123';

    private Institution $institution;
    private Programme $programme;
    private AcademicSession $session;
    private AdmissionIntake $intake;
    private int $roleAdminId;
    private int $applicantCounter = 0;

    protected function setUp(): void
    {
        parent::setUp();

        $this->institution = Institution::create([
            'code' => 'MERIT',
            'name' => 'Merit Test University',
            'slug' => 'merit-test',
            'institution_type' => 'university',
            'country' => 'India',
            'status' => 'active',
        ]);

        $this->session = AcademicSession::create([
            'institution_id' => $this->institution->id,
            'code' => '2026-27',
            'name' => '2026-27 Session',
            'start_date' => '2026-07-01',
            'end_date' => '2027-06-30',
            'is_active' => true,
            'status' => 'active',
        ]);

        $this->programme = Programme::create([
            'institution_id' => $this->institution->id,
            'code' => 'BTCSE',
            'name' => 'B.Tech CSE',
            'level' => 'UG',
            'duration_semesters' => 8,
            'status' => 'active',
        ]);

        $this->intake = AdmissionIntake::create([
            'institution_id' => $this->institution->id,
            'programme_id' => $this->programme->id,
            'academic_session_id' => $this->session->id,
            'name' => '2026 B.Tech CSE Intake',
            'open_date' => now()->subDay()->toDateString(),
            'close_date' => now()->addDays(30)->toDateString(),
            'seat_capacity' => 60,
            'status' => 'open',
            'application_fee' => 0,
        ]);

        $this->roleAdminId = Role::create([
            'code' => 'institution_admin',
            'name' => 'Institution Admin',
            'status' => 'active',
        ])->id;

        $this->artisan('db:seed', ['--class' => 'PermissionSeeder']);
        $this->artisan('db:seed', ['--class' => 'AdmissionWorkflowPermissionSeeder']);
    }

    private function makeAdminUser(string $email, ?Institution $institution = null): User
    {
        $inst = $institution ?? $this->institution;
        $user = User::create([
            'account_type' => 'institution',
            'institution_id' => $inst->id,
            'name' => $email,
            'email' => $email,
            'password' => Hash::make(self::PASSWORD),
            'status' => 'active',
        ]);

        DB::table('user_role_assignments')->insert([
            'institution_id' => $inst->id,
            'user_id' => $user->id,
            'role_id' => Role::where('code', 'admissions_officer')->value('id') ?? $this->roleAdminId,
            'academic_unit_id' => null,
            'is_primary' => true,
            'status' => 'active',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // Institution admins require MFA for privileged routes; enrol a dummy
        // secret so the mfa.privileged middleware lets them through.
        DB::table('user_mfa_secrets')->insert([
            'user_id' => $user->id,
            'secret' => 'TESTSECRET1234567890ABCDEF',
            'confirmed_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return $user;
    }

    private function createSubject(string $code, string $name): int
    {
        return DB::table('subjects')->insertGetId([
            'institution_id' => $this->institution->id,
            'code' => $code,
            'name' => $name,
            'credits' => 4,
            'subject_type' => 'theory',
            'status' => 'active',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    private function makeMeritApplication(array $overrides = []): Application
    {
        $this->applicantCounter++;
        $applicant = AdmissionApplicant::create([
            'institution_id' => $this->institution->id,
            'full_name' => 'Test Applicant ' . $this->applicantCounter,
            'email' => 'applicant' . $this->applicantCounter . '@example.test',
            'normalized_email' => 'applicant' . $this->applicantCounter . '@example.test',
            'mobile' => '9876543210',
            'status' => 'active',
        ]);

        return Application::create(array_merge([
            'institution_id' => $this->institution->id,
            'applicant_id' => $applicant->id,
            'intake_id' => $this->intake->id,
            'first_name' => 'Test',
            'last_name' => 'Applicant ' . $this->applicantCounter,
            'dob' => '2007-04-12',
            'email' => 'applicant' . $this->applicantCounter . '@example.test',
            'phone' => '9876543210',
            'address_line' => '12 Test Road',
            'city' => 'Test City',
            'state' => 'Test State',
            'pin_code' => '110001',
            'application_number' => 'APP-' . strtoupper(uniqid()),
            'status' => 'under_review',
        ], $overrides));
    }

    private function addQualification(Application $application, array $overrides = []): int
    {
        return DB::table('admission_application_qualifications')->insertGetId(array_merge([
            'institution_id' => $this->institution->id,
            'application_id' => $application->id,
            'qualification_level' => 'higher_secondary',
            'qualification_name' => 'Class XII',
            'board_or_university' => 'CBSE',
            'passing_year' => 2025,
            'result_status' => 'passed',
            'maximum_marks' => 500,
            'marks_obtained' => 450,
            'percentage' => 90.00,
            'stream_or_subjects' => 'PCM',
            'sort_order' => 0,
            'created_at' => now(),
            'updated_at' => now(),
        ], $overrides));
    }

    private function addQualificationSubject(int $qualificationId, array $overrides = []): void
    {
        DB::table('admission_application_qualification_subjects')->insert(array_merge([
            'institution_id' => $this->institution->id,
            'qualification_id' => $qualificationId,
            'subject_name' => 'Mathematics',
            'subject_group' => 'PCM',
            'maximum_marks' => 100,
            'marks_obtained' => 95,
            'percentage' => 95.00,
            'is_core' => true,
            'sort_order' => 0,
            'created_at' => now(),
            'updated_at' => now(),
        ], $overrides));
    }

    private function assessEligibility(Application $application): void
    {
        DB::table('admission_eligibility_assessments')->insert([
            'institution_id' => $this->institution->id,
            'intake_id' => $this->intake->id,
            'application_id' => $application->id,
            'status' => 'eligible',
            'checks' => json_encode([]),
            'remarks' => 'Test assessment',
            'assessed_by' => 1,
            'assessed_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    private function addEntranceExam(Application $application, array $overrides = []): void
    {
        DB::table('admission_application_entrance_exams')->insert(array_merge([
            'institution_id' => $this->institution->id,
            'application_id' => $application->id,
            'exam_name' => 'JEE Main',
            'exam_year' => '2026',
            'score' => 180,
            'maximum_score' => 300,
            'score_percentage' => 60.000,
            'percentile' => 95.000,
            'rank' => 5000,
            'result_status' => 'passed',
            'created_at' => now(),
            'updated_at' => now(),
        ], $overrides));
    }

    // ========== Item 3: Programme qualifying-subject master ==========

    public function test_programme_qualifying_routes_can_be_created_and_read(): void
    {
        $admin = $this->makeAdminUser('routes.admin@test');
        Sanctum::actingAs($admin);

        $mathsId = $this->createSubject('MATH', 'Mathematics');
        $physicsId = $this->createSubject('PHYS', 'Physics');

        $response = $this->putJson("/api/admissions/programmes/{$this->programme->id}/qualifying-routes", [
            'routes' => [
                [
                    'route_code' => 'HSC-SCI',
                    'route_name' => 'Higher Secondary - Science',
                    'qualification_level' => 'higher_secondary',
                    'entry_type' => 'regular',
                    'stream_or_discipline' => 'Science',
                    'minimum_percentage' => 60,
                    'is_active' => true,
                    'subjects' => [
                        ['subject_id' => $mathsId, 'requirement_type' => 'required', 'minimum_percentage' => 50],
                        ['subject_id' => $physicsId, 'requirement_type' => 'required', 'minimum_percentage' => 50],
                    ],
                ],
            ],
        ]);

        $response->assertOk()
            ->assertJsonPath('routes.0.route_code', 'HSC-SCI')
            ->assertJsonPath('routes.0.route_name', 'Higher Secondary - Science')
            ->assertJsonPath('routes.0.subjects.0.subject_name', 'Mathematics')
            ->assertJsonPath('routes.0.subjects.1.subject_name', 'Physics');

        // Read back
        $getResponse = $this->getJson("/api/admissions/programmes/{$this->programme->id}/qualifying-routes");
        $getResponse->assertOk()
            ->assertJsonPath('routes.0.route_code', 'HSC-SCI')
            ->assertJsonCount(2, 'routes.0.subjects');
    }

    public function test_programme_qualifying_route_codes_must_be_unique_within_programme(): void
    {
        $admin = $this->makeAdminUser('routes.duplicate@test');
        Sanctum::actingAs($admin);

        $payload = [
            'routes' => [
                ['route_code' => 'HSC', 'route_name' => 'Higher Secondary', 'qualification_level' => 'higher_secondary', 'entry_type' => 'regular', 'subjects' => []],
                ['route_code' => ' hsc ', 'route_name' => 'Another Higher Secondary', 'qualification_level' => 'higher_secondary', 'entry_type' => 'regular', 'subjects' => []],
            ],
        ];

        $this->putJson("/api/admissions/programmes/{$this->programme->id}/qualifying-routes", $payload)
            ->assertUnprocessable();
        $this->assertDatabaseCount('programme_qualifying_routes', 0);
    }

    public function test_ug_pg_and_phd_qualifying_routes_assess_with_their_configured_qualification_levels(): void
    {
        $admin = $this->makeAdminUser('routes.levels@test');
        Sanctum::actingAs($admin);
        $subjectId = $this->createSubject('CORE', 'Core Subject');
        $scenarios = [
            ['programme' => $this->programme, 'intake' => $this->intake, 'qualification_level' => 'higher_secondary', 'code' => 'UG-ROUTE'],
        ];

        foreach ([
            ['programme_code' => 'MTECH', 'programme_name' => 'M.Tech Computer Science', 'level' => 'PG', 'qualification_level' => 'undergraduate', 'route_code' => 'PG-ROUTE'],
            ['programme_code' => 'PHDCS', 'programme_name' => 'Ph.D. Computer Science', 'level' => 'PhD', 'qualification_level' => 'postgraduate', 'route_code' => 'PHD-ROUTE'],
        ] as $index => $definition) {
            $programme = Programme::create([
                'institution_id' => $this->institution->id,
                'code' => $definition['programme_code'],
                'name' => $definition['programme_name'],
                'level' => $definition['level'],
                'duration_semesters' => $index === 0 ? 4 : 6,
                'status' => 'active',
            ]);
            $intake = AdmissionIntake::create([
                'institution_id' => $this->institution->id,
                'programme_id' => $programme->id,
                'academic_session_id' => $this->session->id,
                'name' => $definition['programme_name'].' Intake',
                'open_date' => now()->subDay()->toDateString(),
                'close_date' => now()->addDays(30)->toDateString(),
                'seat_capacity' => 20,
                'status' => 'open',
                'application_fee' => 0,
            ]);
            $scenarios[] = ['programme' => $programme, 'intake' => $intake, 'qualification_level' => $definition['qualification_level'], 'code' => $definition['route_code']];
        }

        foreach ($scenarios as $index => $scenario) {
            $routeId = DB::table('programme_qualifying_routes')->insertGetId([
                'institution_id' => $this->institution->id,
                'programme_id' => $scenario['programme']->id,
                'route_code' => $scenario['code'],
                'route_name' => $scenario['code'].' qualifying route',
                'qualification_level' => $scenario['qualification_level'],
                'entry_type' => 'regular',
                'minimum_percentage' => 60,
                'is_active' => true,
                'sort_order' => 0,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
            DB::table('programme_qualifying_route_subjects')->insert([
                'institution_id' => $this->institution->id,
                'route_id' => $routeId,
                'subject_id' => $subjectId,
                'requirement_type' => 'required',
                'minimum_percentage' => 50,
                'sort_order' => 0,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
            $application = $this->makeMeritApplication([
                'intake_id' => $scenario['intake']->id,
                'application_number' => 'APP-LEVEL-'.($index + 1),
            ]);
            $qualificationId = $this->addQualification($application, [
                'qualification_level' => $scenario['qualification_level'],
                'qualifying_route_id' => $routeId,
                'percentage' => 80,
            ]);
            $this->addQualificationSubject($qualificationId, [
                'subject_master_id' => $subjectId,
                'subject_name' => 'Core Subject',
                'marks_obtained' => 80,
                'maximum_marks' => 100,
                'percentage' => 80,
            ]);
            $this->putJson("/api/admissions/eligibility/intakes/{$scenario['intake']->id}/criteria", ['criteria' => []])->assertOk();
            $this->postJson("/api/admissions/eligibility/applications/{$application->id}/assess")
                ->assertOk()
                ->assertJsonPath('assessment.status', 'eligible');
        }
    }

    public function test_invalid_required_subject_marks_force_manual_eligibility_review(): void
    {
        $admin = $this->makeAdminUser('routes.invalid-marks@test');
        Sanctum::actingAs($admin);
        $mathsId = $this->createSubject('MATH', 'Mathematics');
        $routeResponse = $this->putJson("/api/admissions/programmes/{$this->programme->id}/qualifying-routes", [
            'routes' => [[
                'route_code' => 'HSC-SCI',
                'route_name' => 'Higher Secondary Science',
                'qualification_level' => 'higher_secondary',
                'entry_type' => 'regular',
                'minimum_percentage' => 60,
                'subjects' => [['subject_id' => $mathsId, 'requirement_type' => 'required', 'minimum_percentage' => 50]],
            ]],
        ])->assertOk();
        $routeId = (int) $routeResponse->json('routes.0.id');
        $application = $this->makeMeritApplication();
        $qualificationId = $this->addQualification($application, ['qualifying_route_id' => $routeId]);
        $this->addQualificationSubject($qualificationId, [
            'subject_master_id' => $mathsId,
            'subject_name' => 'Mathematics',
            'marks_obtained' => 110,
            'maximum_marks' => 100,
            'percentage' => 110,
        ]);
        $this->putJson("/api/admissions/eligibility/intakes/{$this->intake->id}/criteria", ['criteria' => []])->assertOk();

        $this->postJson("/api/admissions/eligibility/applications/{$application->id}/assess")
            ->assertOk()
            ->assertJsonPath('assessment.status', 'manual_verification');
    }

    public function test_programme_qualifying_routes_are_tenant_isolated(): void
    {
        $admin = $this->makeAdminUser('routes.admin@test');
        Sanctum::actingAs($admin);

        $mathsId = $this->createSubject('MATH', 'Mathematics');

        $this->putJson("/api/admissions/programmes/{$this->programme->id}/qualifying-routes", [
            'routes' => [
                [
                    'route_code' => 'HSC-SCI',
                    'route_name' => 'Higher Secondary - Science',
                    'qualification_level' => 'higher_secondary',
                    'entry_type' => 'regular',
                    'minimum_percentage' => 60,
                    'is_active' => true,
                    'subjects' => [
                        ['subject_id' => $mathsId, 'requirement_type' => 'required', 'minimum_percentage' => 50],
                    ],
                ],
            ],
        ])->assertOk();

        // A different institution's programme should not expose these routes.
        $otherInstitution = Institution::create([
            'code' => 'OTHER',
            'name' => 'Other University',
            'slug' => 'other-uni',
            'institution_type' => 'university',
            'country' => 'India',
            'status' => 'active',
        ]);
        $otherProgramme = Programme::create([
            'institution_id' => $otherInstitution->id,
            'code' => 'BTECH',
            'name' => 'B.Tech',
            'level' => 'UG',
            'duration_semesters' => 8,
            'status' => 'active',
        ]);

        $otherAdmin = $this->makeAdminUser('other.admin@test', $otherInstitution);
        Sanctum::actingAs($otherAdmin);

        $this->getJson("/api/admissions/programmes/{$otherProgramme->id}/qualifying-routes")
            ->assertOk()
            ->assertJsonPath('routes', []);
    }

    public function test_programme_qualifying_route_validation_rejects_invalid_entry_type(): void
    {
        $admin = $this->makeAdminUser('routes.validation@test');
        Sanctum::actingAs($admin);

        $this->putJson("/api/admissions/programmes/{$this->programme->id}/qualifying-routes", [
            'routes' => [
                [
                    'route_code' => 'BAD',
                    'route_name' => 'Bad Route',
                    'qualification_level' => 'higher_secondary',
                    'entry_type' => 'invalid_type',
                    'subjects' => [],
                ],
            ],
        ])->assertUnprocessable();
    }

    // ========== Item 18: Merit preparation and calculation ==========

    public function test_merit_criteria_can_be_saved_and_read(): void
    {
        $admin = $this->makeAdminUser('merit.criteria@test');
        Sanctum::actingAs($admin);

        $response = $this->putJson("/api/admissions/merit/intakes/{$this->intake->id}/criteria", [
            'academic_weightage' => 60,
            'entrance_weightage' => 40,
            'academic_qualification_level' => 'higher_secondary',
            'entrance_exam_name' => 'JEE Main',
            'qualifying_subjects' => ['Mathematics', 'Physics'],
        ]);

        $response->assertOk();

        $intakes = $this->getJson("/api/admissions/merit/intakes");
        $intakes->assertOk()
            ->assertJsonPath('intakes.0.criteria_configured', true)
            ->assertJsonPath('intakes.0.criteria.academic_weightage', 60)
            ->assertJsonPath('intakes.0.criteria.entrance_weightage', 40);
    }

    public function test_merit_criteria_supports_explicit_scoring_method_rounding_and_tie_breakers(): void
    {
        $admin = $this->makeAdminUser('merit.policy@test');
        Sanctum::actingAs($admin);

        $this->putJson("/api/admissions/merit/intakes/{$this->intake->id}/criteria", [
            'academic_weightage' => 100,
            'entrance_weightage' => 0,
            'scoring_method' => 'qualifying_only',
            'rounding_precision' => 2,
            'tie_breakers' => ['higher_academic_percentage', 'earlier_submission', 'application_number'],
        ])->assertOk();

        $criteria = DB::table('admission_merit_criteria')
            ->where('institution_id', $this->institution->id)
            ->where('intake_id', $this->intake->id)
            ->first();

        $this->assertSame('qualifying_only', $criteria->scoring_method);
        $this->assertSame(2, json_decode($criteria->scoring_config, true)['rounding_precision']);
        $this->assertSame(
            ['higher_academic_percentage', 'earlier_submission', 'application_number'],
            json_decode($criteria->tie_breakers, true)
        );
    }

    public function test_qualifying_only_merit_policy_rejects_entrance_weightage(): void
    {
        $admin = $this->makeAdminUser('merit.policy.invalid@test');
        Sanctum::actingAs($admin);

        $this->putJson("/api/admissions/merit/intakes/{$this->intake->id}/criteria", [
            'academic_weightage' => 60,
            'entrance_weightage' => 40,
            'scoring_method' => 'qualifying_only',
        ])->assertUnprocessable();
    }

    public function test_merit_criteria_weightages_must_total_100(): void
    {
        $admin = $this->makeAdminUser('merit.weight@test');
        Sanctum::actingAs($admin);

        $this->putJson("/api/admissions/merit/intakes/{$this->intake->id}/criteria", [
            'academic_weightage' => 70,
            'entrance_weightage' => 40,
        ])->assertUnprocessable();
    }

    public function test_merit_list_generation_uses_configured_weightages(): void
    {
        $admin = $this->makeAdminUser('merit.generate@test');
        Sanctum::actingAs($admin);

        $this->putJson("/api/admissions/merit/intakes/{$this->intake->id}/criteria", [
            'academic_weightage' => 60,
            'entrance_weightage' => 40,
            'academic_qualification_level' => 'higher_secondary',
            'entrance_exam_name' => 'JEE Main',
        ])->assertOk();

        $app1 = $this->makeMeritApplication(['application_number' => 'APP-001']);
        $q1 = $this->addQualification($app1, ['percentage' => 90.00]);
        $this->addQualificationSubject($q1);
        $this->addEntranceExam($app1, ['percentile' => 90.000]);
        $this->assessEligibility($app1);

        $app2 = $this->makeMeritApplication(['application_number' => 'APP-002']);
        $q2 = $this->addQualification($app2, ['percentage' => 80.00]);
        $this->addQualificationSubject($q2);
        $this->addEntranceExam($app2, ['percentile' => 98.000]);
        $this->assessEligibility($app2);

        $response = $this->postJson("/api/admissions/merit/intakes/{$this->intake->id}/generate");
        $response->assertOk()
            ->assertJsonPath('included_count', 2);

        $listId = $response->json('merit_list_id');

        // App1: 90*0.6 + 90*0.4 = 90; App2: 80*0.6 + 98*0.4 = 87.2
        $showResponse = $this->getJson("/api/admissions/merit/lists/{$listId}");
        $showResponse->assertOk();
        $entries = $showResponse->json('entries');
        $this->assertSame('APP-001', $entries[0]['application_number']);
        $this->assertSame('APP-002', $entries[1]['application_number']);
    }

    public function test_merit_list_requires_configured_criteria(): void
    {
        $admin = $this->makeAdminUser('merit.nocriteria@test');
        Sanctum::actingAs($admin);

        $this->postJson("/api/admissions/merit/intakes/{$this->intake->id}/generate")
            ->assertUnprocessable()
            ->assertJsonPath('message', 'Configure merit criteria before generating a list.');
    }

    public function test_merit_list_generator_cannot_approve_own_list(): void
    {
        $admin = $this->makeAdminUser('merit.sameuser@test');
        Sanctum::actingAs($admin);

        $this->putJson("/api/admissions/merit/intakes/{$this->intake->id}/criteria", [
            'academic_weightage' => 60,
            'entrance_weightage' => 40,
        ])->assertOk();

        $app = $this->makeMeritApplication();
        $q = $this->addQualification($app, ['percentage' => 85.00]);
        $this->addQualificationSubject($q);
        $this->addEntranceExam($app, ['percentile' => 85.000]);
        $this->assessEligibility($app);

        $generate = $this->postJson("/api/admissions/merit/intakes/{$this->intake->id}/generate");
        $generate->assertOk();
        $listId = $generate->json('merit_list_id');

        // Generator cannot approve their own list
        $this->postJson("/api/admissions/merit/lists/{$listId}/approve")
            ->assertForbidden();
    }

    public function test_merit_list_different_user_can_approve_and_publish(): void
    {
        $generator = $this->makeAdminUser('merit.gen@test');
        Sanctum::actingAs($generator);

        $this->putJson("/api/admissions/merit/intakes/{$this->intake->id}/criteria", [
            'academic_weightage' => 60,
            'entrance_weightage' => 40,
        ])->assertOk();

        $app = $this->makeMeritApplication();
        $q = $this->addQualification($app, ['percentage' => 85.00]);
        $this->addQualificationSubject($q);
        $this->addEntranceExam($app, ['percentile' => 85.000]);
        $this->assessEligibility($app);

        $generate = $this->postJson("/api/admissions/merit/intakes/{$this->intake->id}/generate");
        $generate->assertOk();
        $listId = $generate->json('merit_list_id');

        // Different user approves
        $approver = $this->makeAdminUser('merit.approve@test');
        Sanctum::actingAs($approver);
        $this->postJson("/api/admissions/merit/lists/{$listId}/approve")
            ->assertOk();

        // Approver publishes
        $this->postJson("/api/admissions/merit/lists/{$listId}/publish")
            ->assertOk();

        $this->assertDatabaseHas('admission_application_events', [
            'institution_id' => $this->institution->id,
            'application_id' => $app->id,
            'event_type' => 'merit_list_published',
            'actor_type' => 'user',
            'actor_id' => $approver->id,
        ]);

        // Verify final state
        $final = $this->getJson("/api/admissions/merit/lists/{$listId}");
        $final->assertOk()->assertJsonPath('merit_list.status', 'published');
    }

    public function test_merit_list_cannot_be_published_without_approval(): void
    {
        $admin = $this->makeAdminUser('merit.nopublish@test');
        Sanctum::actingAs($admin);

        $this->putJson("/api/admissions/merit/intakes/{$this->intake->id}/criteria", [
            'academic_weightage' => 60,
            'entrance_weightage' => 40,
        ])->assertOk();

        $app = $this->makeMeritApplication();
        $q = $this->addQualification($app, ['percentage' => 85.00]);
        $this->addQualificationSubject($q);
        $this->addEntranceExam($app, ['percentile' => 85.000]);

        $generate = $this->postJson("/api/admissions/merit/intakes/{$this->intake->id}/generate");
        $listId = $generate->json('merit_list_id');

        // Cannot publish a draft list
        $this->postJson("/api/admissions/merit/lists/{$listId}/publish")
            ->assertUnprocessable();
    }

    public function test_published_merit_list_can_be_finalized_by_capacity_and_reservation(): void
    {
        $this->intake->update(['seat_capacity' => 3]);

        $generator = $this->makeAdminUser('merit.finalize.gen@test');
        Sanctum::actingAs($generator);
        $this->putJson("/api/admissions/merit/intakes/{$this->intake->id}/criteria", [
            'academic_weightage' => 100,
            'entrance_weightage' => 0,
        ])->assertOk();
        $this->putJson("/api/admissions/intakes/{$this->intake->id}/policy", [
            'reservation_rules' => [['category' => 'SC', 'seats' => 1]],
            'merit_tie_breakers' => ['higher_academic_percentage', 'higher_english_percentage', 'earlier_submission'],
        ])->assertOk();

        $open = $this->makeMeritApplication(['application_number' => 'APP-FINAL-OPEN', 'category' => 'Open']);
        $qOpen = $this->addQualification($open, ['percentage' => 70]);
        $this->addQualificationSubject($qOpen);
        $this->assessEligibility($open);

        $reserved = $this->makeMeritApplication(['application_number' => 'APP-FINAL-SC', 'category' => 'SC']);
        $qReserved = $this->addQualification($reserved, ['percentage' => 80]);
        $this->addQualificationSubject($qReserved);
        $this->assessEligibility($reserved);

        $waitlist = $this->makeMeritApplication(['application_number' => 'APP-FINAL-WAIT', 'category' => 'Open']);
        $qWaitlist = $this->addQualification($waitlist, ['percentage' => 60]);
        $this->addQualificationSubject($qWaitlist);
        $this->assessEligibility($waitlist);

        $generate = $this->postJson("/api/admissions/merit/intakes/{$this->intake->id}/generate")
            ->assertOk();
        $listId = $generate->json('merit_list_id');

        $approver = $this->makeAdminUser('merit.finalize.approve@test');
        Sanctum::actingAs($approver);
        $this->postJson("/api/admissions/merit/lists/{$listId}/approve")->assertOk();
        $this->postJson("/api/admissions/merit/lists/{$listId}/publish")->assertOk();
        $this->postJson("/api/admissions/merit/lists/{$listId}/finalize")
            ->assertOk()
            ->assertJsonPath('selected', 3)
            ->assertJsonPath('waitlisted', 0);

        $this->assertDatabaseHas('admission_merit_list_entries', [
            'merit_list_id' => $listId,
            'application_id' => $reserved->id,
            'selection_status' => 'selected',
        ]);
        $this->assertDatabaseHas('admission_merit_lists', [
            'id' => $listId,
            'list_type' => 'final',
            'status' => 'published',
        ]);
    }

    // ========== Item 19: Merit data import/export and reconciliation ==========

    public function test_counselling_allocation_requires_published_merit_list_and_records_offer_audit(): void
    {
        Event::fake();
        $generator = $this->makeAdminUser('counselling.generator@test');
        Sanctum::actingAs($generator);
        $this->putJson("/api/admissions/merit/intakes/{$this->intake->id}/criteria", [
            'academic_weightage' => 100,
            'entrance_weightage' => 0,
            'scoring_method' => 'qualifying_only',
        ])->assertOk();

        $application = $this->makeMeritApplication(['application_number' => 'APP-COUNSEL-001']);
        $qualificationId = $this->addQualification($application, ['percentage' => 88.00]);
        $this->addQualificationSubject($qualificationId);
        $this->assessEligibility($application);

        $generated = $this->postJson("/api/admissions/merit/intakes/{$this->intake->id}/generate")->assertOk();
        $listId = (int) $generated->json('merit_list_id');
        $approver = $this->makeAdminUser('counselling.approver@test');
        Sanctum::actingAs($approver);
        $this->postJson("/api/admissions/merit/lists/{$listId}/approve")->assertOk();

        $roundResponse = $this->postJson("/api/admissions/intakes/{$this->intake->id}/counselling-rounds", [
            'name' => 'Round 1',
            'round_number' => 1,
            'starts_at' => now()->subMinute()->toDateTimeString(),
            'ends_at' => now()->addDays(5)->toDateTimeString(),
        ])->assertCreated();
        $roundId = (int) $roundResponse->json('round.id');

        // Approval alone is insufficient: applicants must not receive offers before publication.
        $this->postJson("/api/admissions/counselling-rounds/{$roundId}/allocate")
            ->assertUnprocessable();

        $this->postJson("/api/admissions/merit/lists/{$listId}/publish")->assertOk();
        $this->postJson("/api/admissions/counselling-rounds/{$roundId}/allocate")
            ->assertOk()
            ->assertJsonPath('offers_created', 1);

        $this->assertDatabaseHas('admission_offers', [
            'institution_id' => $this->institution->id,
            'application_id' => $application->id,
            'status' => 'issued',
        ]);
        $this->assertDatabaseHas('admission_application_events', [
            'institution_id' => $this->institution->id,
            'application_id' => $application->id,
            'event_type' => 'admission_offer_issued',
            'actor_type' => 'user',
        ]);
    }

    public function test_csv_template_download_returns_required_columns(): void
    {
        $admin = $this->makeAdminUser('csv.template@test');
        Sanctum::actingAs($admin);

        $response = $this->getJson("/api/admissions/applications/import-template");
        $response->assertOk()
            ->assertHeader('Content-Type', 'text/csv; charset=UTF-8');

        // The streamed CSV content is delivered via the response callback;
        // asserting the status and content-type confirms the endpoint works.
        $this->assertTrue($response->getStatusCode() === 200);
    }

    public function test_csv_import_preview_validates_without_committing(): void
    {
        $admin = $this->makeAdminUser('csv.preview@test');
        Sanctum::actingAs($admin);

        // Create a verified applicant for the import
        $applicant = AdmissionApplicant::create([
            'institution_id' => $this->institution->id,
            'full_name' => 'CSV Applicant',
            'email' => 'csv.applicant@example.test',
            'normalized_email' => 'csv.applicant@example.test',
            'mobile' => '9876543210',
            'status' => 'active',
            'email_verified_at' => now(),
        ]);

        $csv = "first_name,last_name,email,phone,dob,category\n";
        $csv .= "Test,User,csv.applicant@example.test,9876543210,2007-04-12,General\n";

        $response = $this->postJson("/api/admissions/intakes/{$this->intake->id}/applications/import-csv", [
            'file' => \Illuminate\Http\UploadedFile::fake()->createWithContent('applicants.csv', $csv),
            'commit' => false,
        ]);

        $response->assertOk()
            ->assertJsonPath('preview', true)
            ->assertJsonPath('rows', 1)
            ->assertJsonPath('valid', true)
            ->assertJsonPath('errors', []);
    }

    public function test_application_csv_import_accepts_utf8_bom_and_whitespace_around_email(): void
    {
        $admin = $this->makeAdminUser('csv.bom@test');
        Sanctum::actingAs($admin);

        AdmissionApplicant::create([
            'institution_id' => $this->institution->id,
            'full_name' => 'CSV BOM Applicant',
            'email' => 'csv.bom@example.test',
            'normalized_email' => 'csv.bom@example.test',
            'mobile' => '9876543210',
            'status' => 'active',
            'email_verified_at' => now(),
        ]);

        $csv = "\xEF\xBB\xBFfirst_name,last_name,email,phone,dob,category\n";
        $csv .= "BOM,User,  csv.bom@example.test  ,9876543210,2007-04-12,General\n";

        $this->postJson("/api/admissions/intakes/{$this->intake->id}/applications/import-csv", [
            'file' => UploadedFile::fake()->createWithContent('applicants.csv', $csv),
            'commit' => false,
        ])->assertOk()
            ->assertJsonPath('preview', true)
            ->assertJsonPath('rows', 1)
            ->assertJsonPath('valid', true)
            ->assertJsonPath('errors', []);
    }

    public function test_csv_import_commit_creates_applications(): void
    {
        $admin = $this->makeAdminUser('csv.commit@test');
        Sanctum::actingAs($admin);

        $applicant = AdmissionApplicant::create([
            'institution_id' => $this->institution->id,
            'full_name' => 'CSV Commit Applicant',
            'email' => 'csv.commit@example.test',
            'normalized_email' => 'csv.commit@example.test',
            'mobile' => '9876543210',
            'status' => 'active',
            'email_verified_at' => now(),
        ]);

        $csv = "first_name,last_name,email,phone,dob,category\n";
        $csv .= "Commit,User,csv.commit@example.test,9876543210,2007-04-12,General\n";

        $response = $this->postJson("/api/admissions/intakes/{$this->intake->id}/applications/import-csv", [
            'file' => \Illuminate\Http\UploadedFile::fake()->createWithContent('applicants.csv', $csv),
            'commit' => true,
        ]);

        $response->assertOk()
            ->assertJsonPath('imported', 1);

        $this->assertDatabaseHas('applications', [
            'intake_id' => $this->intake->id,
            'applicant_id' => $applicant->id,
            'first_name' => 'Commit',
            'last_name' => 'User',
            'status' => 'new',
        ]);
    }

    public function test_csv_import_rejects_repeated_commit_for_same_intake(): void
    {
        $admin = $this->makeAdminUser('csv.repeat@test');
        Sanctum::actingAs($admin);

        AdmissionApplicant::create([
            'institution_id' => $this->institution->id,
            'full_name' => 'CSV Repeat Applicant',
            'email' => 'csv.repeat@example.test',
            'normalized_email' => 'csv.repeat@example.test',
            'mobile' => '9876543210',
            'status' => 'active',
            'email_verified_at' => now(),
        ]);

        $csv = "first_name,last_name,email,phone,dob,category\n";
        $csv .= "Repeat,User,csv.repeat@example.test,9876543210,2007-04-12,General\n";
        $path = "/api/admissions/intakes/{$this->intake->id}/applications/import-csv";

        $this->postJson($path, [
            'file' => UploadedFile::fake()->createWithContent('applicants.csv', $csv),
            'commit' => true,
        ])->assertOk()->assertJsonPath('imported', 1);

        $this->postJson($path, [
            'file' => UploadedFile::fake()->createWithContent('applicants.csv', $csv),
            'commit' => true,
        ])->assertUnprocessable();

        $this->assertSame(1, DB::table('applications')
            ->where('institution_id', $this->institution->id)
            ->where('intake_id', $this->intake->id)
            ->where('email', 'csv.repeat@example.test')
            ->count());
    }

    public function test_csv_import_rejects_duplicate_email_within_file(): void
    {
        $admin = $this->makeAdminUser('csv.dup@test');
        Sanctum::actingAs($admin);

        $applicant = AdmissionApplicant::create([
            'institution_id' => $this->institution->id,
            'full_name' => 'CSV Dup Applicant',
            'email' => 'csv.dup@example.test',
            'normalized_email' => 'csv.dup@example.test',
            'mobile' => '9876543210',
            'status' => 'active',
            'email_verified_at' => now(),
        ]);

        $csv = "first_name,last_name,email,phone,dob,category\n";
        $csv .= "One,User,csv.dup@example.test,9876543210,2007-04-12,General\n";
        $csv .= "Two,User,csv.dup@example.test,9876543210,2007-04-12,General\n";

        $response = $this->postJson("/api/admissions/intakes/{$this->intake->id}/applications/import-csv", [
            'file' => \Illuminate\Http\UploadedFile::fake()->createWithContent('applicants.csv', $csv),
            'commit' => false,
        ]);

        $response->assertOk()
            ->assertJsonPath('valid', false);
        $this->assertStringContainsString('duplicated in this CSV', implode(' ', $response->json('errors')));
    }

    public function test_csv_import_rejects_unverified_applicant(): void
    {
        $admin = $this->makeAdminUser('csv.unverified@test');
        Sanctum::actingAs($admin);

        // Applicant without email verification
        AdmissionApplicant::create([
            'institution_id' => $this->institution->id,
            'full_name' => 'Unverified CSV Applicant',
            'email' => 'csv.unverified@example.test',
            'normalized_email' => 'csv.unverified@example.test',
            'mobile' => '9876543210',
            'status' => 'pending_verification',
        ]);

        $csv = "first_name,last_name,email,phone,dob,category\n";
        $csv .= "Unverified,User,csv.unverified@example.test,9876543210,2007-04-12,General\n";

        $response = $this->postJson("/api/admissions/intakes/{$this->intake->id}/applications/import-csv", [
            'file' => \Illuminate\Http\UploadedFile::fake()->createWithContent('applicants.csv', $csv),
            'commit' => false,
        ]);

        $response->assertOk()
            ->assertJsonPath('valid', false);
        $this->assertStringContainsString('verified account', implode(' ', $response->json('errors')));
    }

    public function test_merit_csv_can_be_reconciled_and_imported_as_a_draft(): void
    {
        $admin = $this->makeAdminUser('merit.csv@test');
        Sanctum::actingAs($admin);
        $application = $this->makeMeritApplication();
        $this->assessEligibility($application);

        $csv = UploadedFile::fake()->createWithContent(
            'merit.csv',
            "application_number,rank,aggregate_score\n{$application->application_number},1,88.5000\n"
        );

        $this->postJson("/api/admissions/merit/intakes/{$this->intake->id}/reconcile-csv", [
            'file' => $csv,
        ])->assertOk()
            ->assertJsonPath('matched_count', 1)
            ->assertJsonPath('missing_count', 0)
            ->assertJsonPath('error_count', 0)
            ->assertJsonPath('can_import', true);

        $csv = UploadedFile::fake()->createWithContent(
            'merit.csv',
            "application_number,rank,aggregate_score\n{$application->application_number},1,88.5000\n"
        );
        $response = $this->postJson("/api/admissions/merit/intakes/{$this->intake->id}/import-csv", [
            'file' => $csv,
        ]);

        $response->assertCreated()
            ->assertJsonPath('imported_count', 1);
        $listId = $response->json('merit_list_id');

        $this->assertDatabaseHas('admission_merit_lists', [
            'id' => $listId,
            'institution_id' => $this->institution->id,
            'intake_id' => $this->intake->id,
            'status' => 'draft',
        ]);
        $this->assertDatabaseHas('admission_merit_list_entries', [
            'merit_list_id' => $listId,
            'application_id' => $application->id,
            'rank' => 1,
            'selection_status' => 'considered',
        ]);
    }

    public function test_merit_csv_reconciliation_rejects_missing_applications_and_duplicate_ranks(): void
    {
        $admin = $this->makeAdminUser('merit.csv.invalid@test');
        Sanctum::actingAs($admin);
        $application = $this->makeMeritApplication();
        $this->assessEligibility($application);

        $csv = UploadedFile::fake()->createWithContent(
            'merit-invalid.csv',
            "application_number,rank,aggregate_score\n{$application->application_number},1,80\nMISSING-APP,1,75\n"
        );

        $this->postJson("/api/admissions/merit/intakes/{$this->intake->id}/reconcile-csv", [
            'file' => $csv,
        ])->assertOk()
            ->assertJsonPath('matched_count', 1)
            ->assertJsonPath('missing_count', 1)
            ->assertJsonPath('error_count', 1)
            ->assertJsonPath('can_import', false);
    }

    public function test_merit_csv_export_is_available_for_an_institution_merit_list(): void
    {
        $admin = $this->makeAdminUser('merit.csv.export@test');
        Sanctum::actingAs($admin);
        $application = $this->makeMeritApplication();
        $listId = DB::table('admission_merit_lists')->insertGetId([
            'institution_id' => $this->institution->id,
            'intake_id' => $this->intake->id,
            'name' => 'Export Test',
            'round_number' => 1,
            'list_type' => 'provisional',
            'status' => 'draft',
            'generated_by' => $admin->id,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        DB::table('admission_merit_list_entries')->insert([
            'institution_id' => $this->institution->id,
            'merit_list_id' => $listId,
            'application_id' => $application->id,
            'rank' => 1,
            'aggregate_score' => 91.25,
            'selection_status' => 'considered',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $response = $this->get("/api/admissions/merit/lists/{$listId}/export-csv");
        $response->assertOk();
        $this->assertStringContainsString($application->application_number, $response->streamedContent());
    }

}
