<?php

namespace Tests\Feature;

use App\Models\AdmissionApplicant;
use App\Models\AdmissionIntake;
use App\Models\Application;
use App\Models\AcademicSession;
use App\Models\Institution;
use App\Models\Programme;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ApplicantPortalWorkflowTest extends TestCase
{
    use RefreshDatabase;

    private Institution $institution;
    private Institution $otherInstitution;
    private AdmissionApplicant $applicant;
    private AdmissionApplicant $otherApplicant;
    private Programme $programme;
    private AdmissionIntake $intake;
    private int $versionId;

    protected function setUp(): void
    {
        parent::setUp();

        $this->institution = Institution::create([
            'code' => 'PORTAL',
            'name' => 'Portal Test University',
            'slug' => 'portal-test',
            'institution_type' => 'university',
            'country' => 'India',
            'status' => 'active',
        ]);

        $this->otherInstitution = Institution::create([
            'code' => 'OTHER',
            'name' => 'Other Test University',
            'slug' => 'other-test',
            'institution_type' => 'university',
            'country' => 'India',
            'status' => 'active',
        ]);

        $session = AcademicSession::create([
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
            'code' => 'BSC',
            'name' => 'B.Sc.',
            'level' => 'UG',
            'duration_semesters' => 6,
            'status' => 'active',
        ]);

        $this->intake = AdmissionIntake::create([
            'institution_id' => $this->institution->id,
            'programme_id' => $this->programme->id,
            'academic_session_id' => $session->id,
            'name' => '2026 B.Sc. Intake',
            'open_date' => now()->subDay()->toDateString(),
            'close_date' => now()->addDays(20)->toDateString(),
            'seat_capacity' => 50,
            'status' => 'open',
            'application_fee' => 0,
        ]);

        $this->applicant = AdmissionApplicant::create([
            'institution_id' => $this->institution->id,
            'full_name' => 'Aarav Sharma',
            'email' => 'aarav@example.test',
            'normalized_email' => 'aarav@example.test',
            'mobile_country_code' => '+91',
            'mobile' => '9876543210',
            'mobile_verified_at' => now(),
            'email_verified_at' => now(),
            'status' => 'active',
            'password' => 'StrongPass@123',
        ]);

        $this->otherApplicant = AdmissionApplicant::create([
            'institution_id' => $this->institution->id,
            'full_name' => 'Meera Nair',
            'email' => 'meera@example.test',
            'normalized_email' => 'meera@example.test',
            'mobile_country_code' => '+91',
            'mobile' => '9876543211',
            'email_verified_at' => now(),
            'status' => 'active',
            'password' => 'StrongPass@123',
        ]);

        $templateId = DB::table('admission_form_templates')->insertGetId([
            'institution_id' => $this->institution->id,
            'programme_id' => $this->programme->id,
            'intake_id' => $this->intake->id,
            'code' => 'PORTAL-TEST',
            'name' => 'Portal Test Form',
            'status' => 'published',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->versionId = DB::table('admission_form_versions')->insertGetId([
            'institution_id' => $this->institution->id,
            'template_id' => $templateId,
            'version_number' => 1,
            'status' => 'published',
            'published_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $personalSection = DB::table('admission_form_sections')->insertGetId([
            'institution_id' => $this->institution->id,
            'form_version_id' => $this->versionId,
            'section_key' => 'personal',
            'title' => 'Personal',
            'is_visible' => true,
            'is_required' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        DB::table('admission_form_fields')->insert([
            'institution_id' => $this->institution->id,
            'section_id' => $personalSection,
            'field_key' => 'admission_category',
            'label' => 'Admission Category',
            'field_type' => 'text',
            'is_required' => false,
            'is_visible' => true,
            'is_applicant_editable' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        Sanctum::actingAs($this->applicant, ['applicant']);
    }

    public function test_applicant_can_create_update_and_read_a_draft_application_and_only_one_per_programme(): void
    {
        $this->getJson('/api/applicant/admissions/intakes')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $this->intake->id);

        $created = $this->postJson('/api/applicant/applications', [
            'intake_id' => $this->intake->id,
        ])->assertCreated()
            ->assertJsonPath('application.status', 'draft');

        $applicationId = $created->json('application.id');
        $this->assertStringStartsWith('APP-', $created->json('application.application_number'));

        // The portal permits a single application per programme. A duplicate
        // must never be created silently.
        $this->postJson('/api/applicant/applications', [
            'intake_id' => $this->intake->id,
        ])->assertStatus(409);

        $this->assertDatabaseCount('applications', 1);

        // A later session/intake for the same programme is also blocked, not
        // just a second application to the same intake.
        $nextSession = AcademicSession::create([
            'institution_id' => $this->institution->id,
            'code' => '2027-28',
            'name' => '2027-28 Session',
            'start_date' => '2027-07-01',
            'end_date' => '2028-06-30',
            'is_active' => true,
            'status' => 'active',
        ]);

        $laterIntake = AdmissionIntake::create([
            'institution_id' => $this->institution->id,
            'programme_id' => $this->programme->id,
            'academic_session_id' => $nextSession->id,
            'name' => '2027 B.Sc. Intake',
            'open_date' => now()->subDay()->toDateString(),
            'close_date' => now()->addDays(20)->toDateString(),
            'seat_capacity' => 50,
            'status' => 'open',
            'application_fee' => 0,
        ]);

        $this->postJson('/api/applicant/applications', [
            'intake_id' => $laterIntake->id,
        ])->assertStatus(409);

        $this->assertDatabaseCount('applications', 1);

        // A programme the applicant already applied for is no longer offered.
        $this->getJson('/api/applicant/admissions/intakes')
            ->assertOk()
            ->assertJsonCount(0, 'data');

        $this->getJson('/api/applicant/applications')
            ->assertOk()
            ->assertJsonPath('data.0.id', $applicationId);

        $this->putJson("/api/applicant/applications/{$applicationId}", [
            'first_name' => 'Aarav',
            'last_name' => 'Sharma',
            'dob' => '2007-04-12',
            'gender' => 'Male',
            'nationality' => 'Indian',
            'phone' => '9876543210',
            'address_line' => '12 University Road',
            'city' => 'Pune',
            'state' => 'Maharashtra',
            'pin_code' => '411001',
        ])->assertOk()
            ->assertJsonPath('application.first_name', 'Aarav')
            ->assertJsonPath('application.dob', '2007-04-12');

        $this->assertDatabaseHas('applications', [
            'id' => $applicationId,
            'applicant_id' => $this->applicant->id,
            'city' => 'Pune',
            'pin_code' => '411001',
        ]);

        $this->putJson("/api/applicant/applications/{$applicationId}/answers", [
            'answers' => ['admission_category' => 'General'],
        ])->assertOk();

        $this->putJson("/api/applicant/applications/{$applicationId}/qualifications", [
            'qualifications' => [[
                'qualification_level' => 'higher_secondary',
                'qualification_name' => 'Class XII',
                'board_or_university' => 'CBSE',
                'passing_year' => 2025,
                'result_status' => 'passed',
                'maximum_marks' => 500,
                'marks_obtained' => 462,
                'percentage' => 92.4,
            ]],
        ])->assertOk();

        $this->getJson("/api/applicant/applications/{$applicationId}/form")
            ->assertOk()
            ->assertJsonPath('application.status', 'draft')
            ->assertJsonPath('answers.admission_category', 'General')
            ->assertJsonPath('qualifications.0.qualification_name', 'Class XII');

        // Another applicant in the same institution cannot read or mutate it.
        Sanctum::actingAs($this->otherApplicant, ['applicant']);

        $this->getJson("/api/applicant/applications/{$applicationId}")->assertNotFound();
        $this->getJson("/api/applicant/applications/{$applicationId}/form")->assertNotFound();
        $this->putJson("/api/applicant/applications/{$applicationId}", ['city' => 'Mumbai'])->assertNotFound();

        // Once submitted, the draft endpoints reject further edits.
        Application::whereKey($applicationId)->update(['status' => 'under_review']);
        Sanctum::actingAs($this->applicant, ['applicant']);

        $this->putJson("/api/applicant/applications/{$applicationId}", ['city' => 'Mumbai'])
            ->assertStatus(409);
        $this->putJson("/api/applicant/applications/{$applicationId}/answers", [
            'answers' => ['admission_category' => 'OBC'],
        ])->assertStatus(409);
        $this->putJson("/api/applicant/applications/{$applicationId}/qualifications", [
            'qualifications' => [[
                'qualification_level' => 'higher_secondary',
                'qualification_name' => 'Class XII',
            ]],
        ])->assertStatus(409);
    }

    public function test_blank_entrance_exam_rows_are_ignored_unless_institution_configured_entrance_scoring_requires_a_result(): void
    {
        $created = $this->postJson('/api/applicant/applications', [
            'intake_id' => $this->intake->id,
        ])->assertCreated();
        $applicationId = (int) $created->json('application.id');

        // An accidentally added empty row must not trigger exam_name validation
        // when the institution has not configured entrance-exam scoring.
        $this->putJson("/api/applicant/applications/{$applicationId}/entrance-exams", [
            'entrance_exams' => [['exam_name' => '']],
        ])->assertOk();
        $this->assertDatabaseMissing('admission_application_entrance_exams', [
            'institution_id' => $this->institution->id,
            'application_id' => $applicationId,
        ]);

        DB::table('admission_merit_criteria')->insert([
            'institution_id' => $this->institution->id,
            'intake_id' => $this->intake->id,
            'scoring_method' => 'weighted',
            'academic_weightage' => 75,
            'entrance_weightage' => 25,
            'is_active' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->putJson("/api/applicant/applications/{$applicationId}/entrance-exams", [
            'entrance_exams' => [['exam_name' => '']],
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['entrance_exams']);
    }

    public function test_an_open_intake_in_another_institution_or_a_closed_intake_is_rejected(): void
    {
        $foreignProgramme = Programme::create([
            'institution_id' => $this->otherInstitution->id,
            'code' => 'BSC',
            'name' => 'B.Sc.',
            'level' => 'UG',
            'duration_semesters' => 6,
            'status' => 'active',
        ]);

        $foreignSession = AcademicSession::create([
            'institution_id' => $this->otherInstitution->id,
            'code' => '2026-27',
            'name' => '2026-27 Session',
            'start_date' => '2026-07-01',
            'end_date' => '2027-06-30',
            'is_active' => true,
            'status' => 'active',
        ]);

        $foreignIntake = AdmissionIntake::create([
            'institution_id' => $this->otherInstitution->id,
            'programme_id' => $foreignProgramme->id,
            'academic_session_id' => $foreignSession->id,
            'name' => 'Foreign Intake',
            'open_date' => now()->subDay()->toDateString(),
            'close_date' => now()->addDays(20)->toDateString(),
            'seat_capacity' => 50,
            'status' => 'open',
            'application_fee' => 0,
        ]);

        $this->postJson('/api/applicant/applications', [
            'intake_id' => $foreignIntake->id,
        ])->assertUnprocessable();

        $this->intake->update([
            'open_date' => now()->subDays(30)->toDateString(),
            'close_date' => now()->subDay()->toDateString(),
        ]);

        $this->postJson('/api/applicant/applications', [
            'intake_id' => $this->intake->id,
        ])->assertUnprocessable();

        $this->assertDatabaseCount('applications', 0);
    }

    public function test_applicant_can_respond_to_an_issued_offer_and_an_expired_offer_returns_to_waitlist(): void
    {
        $application = Application::create([
            'institution_id' => $this->institution->id,
            'applicant_id' => $this->applicant->id,
            'form_version_id' => $this->versionId,
            'intake_id' => $this->intake->id,
            'first_name' => 'Aarav',
            'last_name' => 'Sharma',
            'dob' => '2007-04-12',
            'email' => $this->applicant->email,
            'phone' => $this->applicant->mobile,
            'address_line' => '12 University Road',
            'city' => 'Pune',
            'state' => 'Maharashtra',
            'pin_code' => '411001',
            'application_number' => 'APP-OFFER-0001',
            'status' => 'offered',
        ]);

        $roundId = DB::table('admission_counselling_rounds')->insertGetId([
            'institution_id' => $this->institution->id,
            'intake_id' => $this->intake->id,
            'name' => 'Round 1',
            'round_number' => 1,
            'starts_at' => now()->subDay(),
            'ends_at' => now()->addDays(3),
            'status' => 'allocated',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $allocationId = DB::table('admission_seat_allocations')->insertGetId([
            'institution_id' => $this->institution->id,
            'counselling_round_id' => $roundId,
            'application_id' => $application->id,
            'seat_category' => null,
            'seat_pool' => 'open',
            'allocation_status' => 'offered',
            'allocated_at' => now(),
            'response_deadline' => now()->addDays(3),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $offerId = DB::table('admission_offers')->insertGetId([
            'institution_id' => $this->institution->id,
            'application_id' => $application->id,
            'offer_number' => 'OFF-TEST-0001',
            'offer_type' => 'provisional',
            'status' => 'issued',
            'conditions' => 'Subject to document verification.',
            'issued_at' => now(),
            'expires_at' => now()->addDays(3),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->getJson('/api/applicant/offers')
            ->assertOk()
            ->assertJsonPath('offers.0.id', $offerId)
            ->assertJsonPath('offers.0.status', 'issued')
            ->assertJsonPath('offers.0.application_number', 'APP-OFFER-0001');

        // Offers are strictly scoped to the owning applicant.
        Sanctum::actingAs($this->otherApplicant, ['applicant']);
        $this->postJson("/api/applicant/offers/{$offerId}/respond", [
            'response' => 'accepted',
        ])->assertNotFound();

        Sanctum::actingAs($this->applicant, ['applicant']);
        $this->postJson("/api/applicant/offers/{$offerId}/respond", [
            'response' => 'accepted',
            'remarks' => 'Accepting the offer.',
        ])->assertOk();

        $this->assertDatabaseHas('admission_offers', ['id' => $offerId, 'status' => 'accepted']);
        $this->assertDatabaseHas('admission_seat_allocations', ['id' => $allocationId, 'allocation_status' => 'accepted']);
        $this->assertDatabaseHas('applications', ['id' => $application->id, 'status' => 'admitted']);
        $this->assertDatabaseHas('admission_offer_responses', [
            'offer_id' => $offerId,
            'response' => 'accepted',
        ]);
        $this->assertDatabaseHas('admission_application_events', [
            'institution_id' => $this->institution->id,
            'application_id' => $application->id,
            'event_type' => 'admission_offer_accepted',
            'actor_type' => 'applicant',
        ]);

        $this->postJson("/api/applicant/offers/{$offerId}/respond", [
            'response' => 'rejected',
        ])->assertStatus(422);

        // An expired offer is closed out once, moves the allocation to expired
        // and returns the application to the waitlist without recording an
        // acceptance.
        $expiredOfferId = DB::table('admission_offers')->insertGetId([
            'institution_id' => $this->institution->id,
            'application_id' => $application->id,
            'offer_number' => 'OFF-TEST-0002',
            'offer_type' => 'provisional',
            'status' => 'issued',
            'conditions' => null,
            'issued_at' => now()->subDays(5),
            'expires_at' => now()->subDay(),
            'created_at' => now()->subDays(5),
            'updated_at' => now()->subDays(5),
        ]);

        $expiredRoundId = DB::table('admission_counselling_rounds')->insertGetId([
            'institution_id' => $this->institution->id,
            'intake_id' => $this->intake->id,
            'name' => 'Round 2',
            'round_number' => 2,
            'starts_at' => now()->subDays(6),
            'ends_at' => now()->subDay(),
            'status' => 'allocated',
            'created_at' => now()->subDays(6),
            'updated_at' => now()->subDays(6),
        ]);

        $expiredAllocationId = DB::table('admission_seat_allocations')->insertGetId([
            'institution_id' => $this->institution->id,
            'counselling_round_id' => $expiredRoundId,
            'application_id' => $application->id,
            'seat_category' => null,
            'seat_pool' => 'open',
            'allocation_status' => 'offered',
            'allocated_at' => now()->subDays(5),
            'response_deadline' => now()->subDay(),
            'created_at' => now()->subDays(5),
            'updated_at' => now()->subDays(5),
        ]);

        DB::table('applications')->where('id', $application->id)->update(['status' => 'offered']);

        $this->postJson("/api/applicant/offers/{$expiredOfferId}/respond", [
            'response' => 'accepted',
        ])->assertStatus(410);

        $this->assertDatabaseHas('admission_offers', ['id' => $expiredOfferId, 'status' => 'expired']);
        $this->assertDatabaseHas('admission_seat_allocations', ['id' => $expiredAllocationId, 'allocation_status' => 'expired']);
        $this->assertDatabaseHas('applications', ['id' => $application->id, 'status' => 'waitlisted']);
        $this->assertDatabaseMissing('admission_offer_responses', ['offer_id' => $expiredOfferId]);
        $this->assertDatabaseHas('admission_application_events', [
            'institution_id' => $this->institution->id,
            'application_id' => $application->id,
            'event_type' => 'admission_offer_expired',
            'actor_type' => 'applicant',
        ]);
    }

    public function test_profile_update_persists_name_and_resets_mobile_verification(): void
    {
        $this->getJson('/api/applicant/profile')
            ->assertOk()
            ->assertJsonPath('applicant.email', 'aarav@example.test')
            ->assertJsonPath('applicant.email_verified_at', $this->applicant->email_verified_at->toISOString());

        $this->putJson('/api/applicant/profile', [
            'full_name' => 'Aarav Sharma',
            'mobile_country_code' => '+91',
            'mobile' => '9876500000',
        ])->assertOk()
            ->assertJsonPath('applicant.mobile', '9876500000');

        $this->assertDatabaseHas('admission_applicants', [
            'id' => $this->applicant->id,
            'mobile' => '9876500000',
        ]);
        $this->assertNull($this->applicant->fresh()->mobile_verified_at);
    }
}
