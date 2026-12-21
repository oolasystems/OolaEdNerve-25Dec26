<?php

namespace Tests\Feature;

use App\Models\AcademicSession;
use App\Models\AdmissionIntake;
use App\Models\Institution;
use App\Models\Programme;
use Database\Seeders\AdmissionDemoApplicantsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class AdmissionDemoDataTest extends TestCase
{
    use RefreshDatabase;

    /**
     * Application statuses the applicant, admissions and public status
     * workflows understand. Demo fixtures must never invent new values.
     */
    private const SUPPORTED_APPLICATION_STATUSES = [
        'new',
        'under_review',
        'shortlisted',
        'waitlisted',
        'offered',
        'rejected',
        'admitted',
        'enrolled',
    ];

    public function test_demo_applicant_seeder_uses_supported_application_statuses(): void
    {
        config(['seeding.seed_users' => true]);

        foreach (['AMU', 'JNU', 'JMI', 'JSPM', 'SPPU'] as $code) {
            $this->seedDemoInstitution($code);
        }

        $this->seed(AdmissionDemoApplicantsSeeder::class);

        $statuses = DB::table('applications')->pluck('status')->all();

        $this->assertCount(5, $statuses, 'The demo seeder should create one application per fictional applicant.');
        foreach ($statuses as $status) {
            $this->assertContains(
                $status,
                self::SUPPORTED_APPLICATION_STATUSES,
                "Demo application status '{$status}' is not part of the supported admission workflow."
            );
        }

        $this->assertSame(
            5,
            DB::table('applications')->where('status', 'under_review')->count(),
            'Demo applications should render as submitted and awaiting review.'
        );
    }

    private function seedDemoInstitution(string $code): void
    {
        $institution = Institution::create([
            'code' => $code,
            'name' => "{$code} Demo University",
            'slug' => strtolower($code) . '-demo',
            'institution_type' => 'university',
            'status' => 'active',
        ]);

        $programme = Programme::create([
            'institution_id' => $institution->id,
            'code' => 'BTCSE',
            'name' => 'B.Tech Computer Science and Engineering',
            'level' => 'UG',
            'duration_semesters' => 8,
            'status' => 'active',
        ]);

        $session = AcademicSession::create([
            'institution_id' => $institution->id,
            'code' => '2026-27',
            'name' => '2026-27 Session',
            'start_date' => '2026-07-01',
            'end_date' => '2027-06-30',
            'is_active' => true,
            'status' => 'active',
        ]);

        $intake = AdmissionIntake::create([
            'institution_id' => $institution->id,
            'programme_id' => $programme->id,
            'academic_session_id' => $session->id,
            'name' => '2026 B.Tech CSE Intake',
            'open_date' => '2026-06-01',
            'close_date' => '2026-08-31',
            'seat_capacity' => 60,
            'status' => 'open',
        ]);

        $templateId = DB::table('admission_form_templates')->insertGetId([
            'institution_id' => $institution->id,
            'programme_id' => $programme->id,
            'intake_id' => $intake->id,
            'code' => 'DEMO-FORM',
            'admission_level' => 'UG',
            'name' => 'Demo Admission Form',
            'status' => 'published',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        DB::table('admission_form_versions')->insert([
            'institution_id' => $institution->id,
            'template_id' => $templateId,
            'version_number' => 1,
            'status' => 'published',
            'published_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }
}
