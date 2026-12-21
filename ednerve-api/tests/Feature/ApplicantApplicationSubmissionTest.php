<?php

namespace Tests\Feature;

use App\Models\AdmissionApplicant;
use App\Models\AcademicSession;
use App\Models\AdmissionIntake;
use App\Models\Application;
use App\Models\Institution;
use App\Models\Programme;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ApplicantApplicationSubmissionTest extends TestCase
{
    use RefreshDatabase;

    private Institution $institution;
    private AdmissionApplicant $applicant;
    private Application $application;
    private int $versionId;

    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake('private');

        $this->institution = Institution::create([
            'code' => 'SUBMIT',
            'name' => 'Submission Test University',
            'slug' => 'submission-test',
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

        $programme = Programme::create([
            'institution_id' => $this->institution->id,
            'code' => 'BSC',
            'name' => 'B.Sc.',
            'level' => 'UG',
            'duration_semesters' => 6,
            'status' => 'active',
        ]);

        $intake = AdmissionIntake::create([
            'institution_id' => $this->institution->id,
            'programme_id' => $programme->id,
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
            'email_verified_at' => now(),
            'status' => 'active',
            'password' => 'StrongPass@123',
        ]);

        $templateId = DB::table('admission_form_templates')->insertGetId([
            'institution_id' => $this->institution->id,
            'programme_id' => $programme->id,
            'intake_id' => $intake->id,
            'code' => 'SUBMISSION-TEST',
            'name' => 'Submission Test Form',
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

        $declarationSection = DB::table('admission_form_sections')->insertGetId([
            'institution_id' => $this->institution->id,
            'form_version_id' => $this->versionId,
            'section_key' => 'declarations',
            'title' => 'Declarations',
            'is_visible' => true,
            'is_required' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $documentSection = DB::table('admission_form_sections')->insertGetId([
            'institution_id' => $this->institution->id,
            'form_version_id' => $this->versionId,
            'section_key' => 'documents',
            'title' => 'Documents',
            'is_visible' => true,
            'is_required' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $academicSection = DB::table('admission_form_sections')->insertGetId([
            'institution_id' => $this->institution->id,
            'form_version_id' => $this->versionId,
            'section_key' => 'academic',
            'title' => 'Academic',
            'is_visible' => true,
            'is_required' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        DB::table('admission_form_fields')->insert([
            [
                'institution_id' => $this->institution->id,
                'section_id' => $declarationSection,
                'field_key' => 'information_declaration',
                'label' => 'Declaration of correct information',
                'field_type' => 'boolean',
                'is_required' => true,
                'is_visible' => true,
                'is_applicant_editable' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'institution_id' => $this->institution->id,
                'section_id' => $documentSection,
                'field_key' => 'photograph',
                'label' => 'Recent photograph',
                'field_type' => 'file',
                'is_required' => true,
                'is_visible' => true,
                'is_applicant_editable' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
        ]);

        $this->application = Application::create([
            'institution_id' => $this->institution->id,
            'applicant_id' => $this->applicant->id,
            'form_version_id' => $this->versionId,
            'intake_id' => $intake->id,
            'first_name' => 'Aarav',
            'last_name' => 'Sharma',
            'dob' => '2007-04-12',
            'email' => $this->applicant->email,
            'phone' => $this->applicant->mobile,
            'address_line' => '12 University Road',
            'city' => 'Pune',
            'state' => 'Maharashtra',
            'pin_code' => '411001',
            'application_number' => 'APP-TEST-0001',
            'status' => 'draft',
        ]);

        Sanctum::actingAs($this->applicant, ['applicant']);
    }

    private function saveDeclaration(bool $accepted = true): void
    {
        DB::table('admission_application_answers')->insert([
            'institution_id' => $this->institution->id,
            'application_id' => $this->application->id,
            'form_version_id' => $this->versionId,
            'field_key' => 'information_declaration',
            'answer_value' => json_encode($accepted),
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    public function test_submission_requires_explicit_declaration_acceptance(): void
    {
        $this->postJson("/api/applicant/applications/{$this->application->id}/submit", [
            'declaration_accepted' => false,
        ])->assertUnprocessable();

        $this->assertDatabaseHas('applications', [
            'id' => $this->application->id,
            'status' => 'draft',
        ]);
    }

    public function test_submission_requires_mandatory_documents_and_academic_qualification(): void
    {
        $this->saveDeclaration();

        $this->postJson("/api/applicant/applications/{$this->application->id}/submit", [
            'declaration_accepted' => true,
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['documents.photograph', 'qualifications']);

        $this->assertDatabaseHas('applications', [
            'id' => $this->application->id,
            'status' => 'draft',
        ]);
    }

    public function test_applicant_can_upload_required_document_and_submit_atomically(): void
    {
        $this->saveDeclaration();

        $qualificationLevelFieldId = DB::table('admission_form_fields')->insertGetId([
            'institution_id' => $this->institution->id,
            'section_id' => DB::table('admission_form_sections')
                ->where('institution_id', $this->institution->id)
                ->where('form_version_id', $this->versionId)
                ->where('section_key', 'academic')
                ->value('id'),
            'field_key' => 'qualification_level',
            'label' => 'Qualification Level',
            'field_type' => 'select',
            'is_required' => true,
            'is_visible' => true,
            'is_applicant_editable' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        (new \Database\Seeders\AdmissionQualificationLevelOptionsSeeder())->run();

        $this->assertDatabaseHas('admission_form_field_options', [
            'field_id' => $qualificationLevelFieldId,
            'option_value' => 'higher_secondary',
            'is_active' => true,
        ]);

        DB::table('admission_application_answers')->insert([
            'institution_id' => $this->institution->id,
            'application_id' => $this->application->id,
            'form_version_id' => $this->versionId,
            'field_key' => 'qualification_level',
            'answer_value' => json_encode('higher_secondary'),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        DB::table('admission_application_qualifications')->insert([
            'institution_id' => $this->institution->id,
            'application_id' => $this->application->id,
            'qualification_level' => 'higher_secondary',
            'qualification_name' => 'Class XII',
            'board_or_university' => 'CBSE',
            'passing_year' => 2025,
            'result_status' => 'passed',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->post("/api/applicant/applications/{$this->application->id}/documents", [
            'document_type' => 'photograph',
            'file' => UploadedFile::fake()->create('applicant-photo.jpg', 100, 'image/jpeg'),
        ])->assertCreated()->assertJsonPath('document.document_type', 'photograph');

        $response = $this->postJson("/api/applicant/applications/{$this->application->id}/submit", [
            'declaration_accepted' => true,
        ]);

        $response->assertOk()
            ->assertJsonPath('application.status', 'under_review')
            ->assertJsonPath('application.application_number', 'APP-TEST-0001');

        $this->assertDatabaseHas('applications', [
            'id' => $this->application->id,
            'status' => 'under_review',
        ]);

        $this->assertDatabaseHas('admission_application_events', [
            'application_id' => $this->application->id,
            'event_type' => 'applicant_submitted',
            'from_status' => 'draft',
            'to_status' => 'under_review',
            'actor_type' => 'applicant',
            'actor_id' => $this->applicant->id,
        ]);

        $event = DB::table('admission_application_events')
            ->where('application_id', $this->application->id)
            ->where('event_type', 'applicant_submitted')
            ->first();

        $metadata = json_decode($event->metadata, true);
        $this->assertTrue($metadata['declaration_accepted']);
        $this->assertNotEmpty($metadata['declaration_accepted_at']);
    }

    public function test_submission_accepts_failed_qualification_result_even_without_a_matching_form_option(): void
    {
        $this->saveDeclaration();

        $resultStatusFieldId = DB::table('admission_form_fields')->insertGetId([
            'institution_id' => $this->institution->id,
            'section_id' => DB::table('admission_form_sections')
                ->where('institution_id', $this->institution->id)
                ->where('form_version_id', $this->versionId)
                ->where('section_key', 'academic')
                ->value('id'),
            'field_key' => 'result_status',
            'label' => 'Result Status',
            'field_type' => 'select',
            'is_required' => true,
            'is_visible' => true,
            'is_applicant_editable' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // Intentionally do not seed a matching option: older form versions only
        // carry passed/appearing/awaited while the portal also offers "failed".
        $this->assertDatabaseMissing('admission_form_field_options', [
            'field_id' => $resultStatusFieldId,
            'option_value' => 'failed',
        ]);

        DB::table('admission_application_answers')->insert([
            'institution_id' => $this->institution->id,
            'application_id' => $this->application->id,
            'form_version_id' => $this->versionId,
            'field_key' => 'result_status',
            'answer_value' => json_encode('failed'),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        DB::table('admission_application_qualifications')->insert([
            'institution_id' => $this->institution->id,
            'application_id' => $this->application->id,
            'qualification_level' => 'higher_secondary',
            'qualification_name' => 'Class XII',
            'board_or_university' => 'CBSE',
            'passing_year' => 2025,
            'result_status' => 'failed',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->post("/api/applicant/applications/{$this->application->id}/documents", [
            'document_type' => 'photograph',
            'file' => UploadedFile::fake()->create('applicant-photo.jpg', 100, 'image/jpeg'),
        ])->assertCreated();

        $this->postJson("/api/applicant/applications/{$this->application->id}/submit", [
            'declaration_accepted' => true,
        ])->assertOk()->assertJsonPath('application.status', 'under_review');
    }

    public function test_duplicate_submission_is_rejected_and_only_one_event_is_recorded(): void
    {
        $this->saveDeclaration();

        DB::table('admission_application_qualifications')->insert([
            'institution_id' => $this->institution->id,
            'application_id' => $this->application->id,
            'qualification_level' => 'higher_secondary',
            'qualification_name' => 'Class XII',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->post("/api/applicant/applications/{$this->application->id}/documents", [
            'document_type' => 'photograph',
            'file' => UploadedFile::fake()->create('applicant-photo.jpg', 100, 'image/jpeg'),
        ])->assertCreated();

        $payload = ['declaration_accepted' => true];
        $this->postJson("/api/applicant/applications/{$this->application->id}/submit", $payload)->assertOk();
        $this->postJson("/api/applicant/applications/{$this->application->id}/submit", $payload)->assertUnprocessable();

        $this->assertDatabaseCount('admission_application_events', 1);
        $this->assertDatabaseHas('applications', [
            'id' => $this->application->id,
            'status' => 'under_review',
        ]);
    }

    public function test_applicant_cannot_upload_documents_after_submission(): void
    {
        $this->application->update(['status' => 'under_review']);

        $this->post("/api/applicant/applications/{$this->application->id}/documents", [
            'document_type' => 'photograph',
            'file' => UploadedFile::fake()->create('applicant-photo.jpg', 100, 'image/jpeg'),
        ])->assertStatus(409);
    }

    public function test_applicant_can_replace_only_a_returned_document_after_submission(): void
    {
        $this->application->update(['status' => 'under_review']);
        $oldDocumentId = DB::table('admission_application_documents')->insertGetId([
            'institution_id' => $this->institution->id,
            'application_id' => $this->application->id,
            'document_type' => 'photograph',
            'original_filename' => 'old-photo.jpg',
            'storage_disk' => 'local',
            'storage_key' => 'admissions/old-photo.jpg',
            'mime_type' => 'image/jpeg',
            'file_size' => 100,
            'verification_status' => 'returned',
            'review_notes' => 'Please upload a clearer image.',
            'created_at' => now()->subMinute(),
            'updated_at' => now(),
        ]);

        $response = $this->post("/api/applicant/applications/{$this->application->id}/documents", [
            'document_type' => 'photograph',
            'file' => UploadedFile::fake()->create('replacement-photo.jpg', 120, 'image/jpeg'),
        ]);

        $response->assertCreated()->assertJsonPath('document.verification_status', 'pending');
        $this->assertDatabaseHas('admission_application_documents', [
            'id' => $oldDocumentId,
            'verification_status' => 'superseded',
        ]);
        $this->assertDatabaseHas('admission_application_events', [
            'application_id' => $this->application->id,
            'event_type' => 'document_reuploaded',
            'actor_type' => 'applicant',
        ]);
        $this->assertSame('under_review', $this->application->fresh()->status);
    }


    public function test_applicant_can_save_subject_wise_marks_for_merit_preparation(): void
    {
        $response = $this->putJson("/api/applicant/applications/{$this->application->id}/qualifications", [
            'qualifications' => [[
                'qualification_level' => 'higher_secondary',
                'qualification_name' => 'Class XII Science',
                'board_or_university' => 'ISC',
                'passing_year' => 2025,
                'result_status' => 'passed',
                'maximum_marks' => 500,
                'marks_obtained' => 456,
                'percentage' => 91.20,
                'stream_or_subjects' => 'Physics, Chemistry, Mathematics, English',
                'subjects' => [
                    ['subject_name' => 'Mathematics', 'maximum_marks' => 100, 'marks_obtained' => 95, 'subject_group' => 'PCM'],
                    ['subject_name' => 'Physics', 'maximum_marks' => 100, 'marks_obtained' => 92, 'subject_group' => 'PCM'],
                    ['subject_name' => 'Chemistry', 'maximum_marks' => 100, 'marks_obtained' => 90, 'subject_group' => 'PCM'],
                    ['subject_name' => 'English', 'maximum_marks' => 100, 'marks_obtained' => 89, 'subject_group' => 'LANGUAGE'],
                ],
            ]],
        ]);

        $response->assertOk();
        $qualificationId = DB::table('admission_application_qualifications')
            ->where('institution_id', $this->institution->id)
            ->where('application_id', $this->application->id)
            ->value('id');

        $this->assertDatabaseHas('admission_application_qualification_subjects', [
            'institution_id' => $this->institution->id,
            'qualification_id' => $qualificationId,
            'subject_name' => 'English',
            'maximum_marks' => 100,
            'marks_obtained' => 89,
            'percentage' => 89.00,
        ]);

        $formResponse = $this->getJson("/api/applicant/applications/{$this->application->id}/form");
        $formResponse->assertOk()
            ->assertJsonPath('qualifications.0.subjects.3.subject_name', 'English')
            ->assertJsonPath('qualifications.0.percentage', 91.2);
    }



    public function test_applicant_can_upload_pdf_document(): void
    {
        $response = $this->post("/api/applicant/applications/{$this->application->id}/documents", [
            'document_type' => 'photograph',
            'file' => UploadedFile::fake()->create('sample-certificate.pdf', 120, 'application/pdf'),
        ]);

        $response->assertCreated()
            ->assertJsonPath('document.original_filename', 'sample-certificate.pdf');

        $this->assertDatabaseHas('admission_application_documents', [
            'institution_id' => $this->institution->id,
            'application_id' => $this->application->id,
            'document_type' => 'photograph',
            'original_filename' => 'sample-certificate.pdf',
            'mime_type' => 'application/pdf',
            'storage_disk' => 'private',
        ]);

        $storedDocument = DB::table('admission_application_documents')
            ->where('institution_id', $this->institution->id)
            ->where('application_id', $this->application->id)
            ->where('document_type', 'photograph')
            ->first();

        $this->assertNotNull($storedDocument);
        Storage::disk('private')->assertExists($storedDocument->storage_key);
    }



    private function addDocumentField(string $key, string $label, bool $required = false): int
    {
        return DB::table('admission_form_fields')->insertGetId([
            'institution_id' => $this->institution->id,
            'section_id' => DB::table('admission_form_sections')
                ->where('institution_id', $this->institution->id)
                ->where('form_version_id', $this->versionId)
                ->where('section_key', 'documents')
                ->value('id'),
            'field_key' => $key,
            'label' => $label,
            'field_type' => 'file',
            'is_required' => $required,
            'is_visible' => true,
            'is_applicant_editable' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    public function test_form_exposes_boolean_editable_flags_and_rejects_answers_for_non_editable_fields(): void
    {
        $contactSection = DB::table('admission_form_sections')->insertGetId([
            'institution_id' => $this->institution->id,
            'form_version_id' => $this->versionId,
            'section_key' => 'contact',
            'title' => 'Contact',
            'is_visible' => true,
            'is_required' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        DB::table('admission_form_fields')->insert([
            [
                'institution_id' => $this->institution->id,
                'section_id' => $contactSection,
                'field_key' => 'email',
                'label' => 'Email Address',
                'field_type' => 'email',
                'is_required' => true,
                'is_visible' => true,
                'is_applicant_editable' => false,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'institution_id' => $this->institution->id,
                'section_id' => $contactSection,
                'field_key' => 'city',
                'label' => 'City',
                'field_type' => 'text',
                'is_required' => true,
                'is_visible' => true,
                'is_applicant_editable' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
        ]);

        // MySQL stores these flags as 0/1; the API contract must be booleans so
        // the portal does not treat a read-only field as editable.
        $sections = $this->getJson("/api/applicant/applications/{$this->application->id}/form")
            ->assertOk()
            ->json('sections');
        $fields = collect($sections)
            ->flatMap(fn ($section) => $section['fields'])
            ->keyBy('field_key');
        $this->assertFalse($fields['email']['is_applicant_editable']);
        $this->assertTrue($fields['city']['is_applicant_editable']);

        $this->putJson("/api/applicant/applications/{$this->application->id}/answers", [
            'answers' => ['email' => 'aarav@example.test'],
        ])->assertUnprocessable()
            ->assertJsonPath('message', 'Field email is not editable in this form.');

        $this->putJson("/api/applicant/applications/{$this->application->id}/answers", [
            'answers' => ['city' => 'Pune'],
        ])->assertOk();
    }

    public function test_uploaded_document_is_persisted_and_returned_after_reload(): void
    {
        $documentId = $this->post("/api/applicant/applications/{$this->application->id}/documents", [
            'document_type' => 'photograph',
            'file' => UploadedFile::fake()->create('photo.jpg', 100, 'image/jpeg'),
        ])->assertCreated()->json('document.id');

        $document = DB::table('admission_application_documents')->find($documentId);
        $this->assertNotNull($document);
        $this->assertSame($this->institution->id, (int) $document->institution_id);
        $this->assertSame($this->application->id, (int) $document->application_id);
        $this->assertSame('photograph', $document->document_type);
        $this->assertSame('private', $document->storage_disk);
        $this->assertStringStartsWith(
            "admissions/{$this->institution->id}/applications/{$this->application->id}/",
            $document->storage_key
        );
        Storage::disk('private')->assertExists($document->storage_key);

        // Reopening/refreshing the application reads the same record back.
        $this->getJson("/api/applicant/applications/{$this->application->id}/form")
            ->assertOk()
            ->assertJsonPath('documents.0.id', $documentId)
            ->assertJsonPath('documents.0.document_type', 'photograph')
            ->assertJsonPath('documents.0.original_filename', 'photo.jpg');
    }

    public function test_reuploading_a_document_replaces_the_draft_record_and_file(): void
    {
        $firstId = $this->post("/api/applicant/applications/{$this->application->id}/documents", [
            'document_type' => 'photograph',
            'file' => UploadedFile::fake()->create('photo-old.jpg', 100, 'image/jpeg'),
        ])->assertCreated()->json('document.id');
        $first = DB::table('admission_application_documents')->find($firstId);

        $secondId = $this->post("/api/applicant/applications/{$this->application->id}/documents", [
            'document_type' => 'photograph',
            'file' => UploadedFile::fake()->create('photo-new.jpg', 120, 'image/jpeg'),
        ])->assertCreated()->json('document.id');

        $this->assertNotSame($firstId, $secondId);
        $this->assertDatabaseMissing('admission_application_documents', ['id' => $firstId]);
        $this->assertDatabaseHas('admission_application_documents', [
            'id' => $secondId,
            'application_id' => $this->application->id,
            'document_type' => 'photograph',
            'original_filename' => 'photo-new.jpg',
        ]);
        $this->assertDatabaseCount('admission_application_documents', 1);
        Storage::disk('private')->assertMissing($first->storage_key);
    }

    public function test_reuploading_an_entrance_scorecard_keeps_the_saved_entrance_exam_reference_valid(): void
    {
        $this->addDocumentField('entrance_scorecard', 'Entrance scorecard');

        $firstId = $this->post("/api/applicant/applications/{$this->application->id}/documents", [
            'document_type' => 'entrance_scorecard',
            'file' => UploadedFile::fake()->create('scorecard-old.pdf', 100, 'application/pdf'),
        ])->assertCreated()->json('document.id');

        $this->putJson("/api/applicant/applications/{$this->application->id}/entrance-exams", [
            'entrance_exams' => [[
                'exam_name' => 'JEE Main',
                'scorecard_document_id' => $firstId,
            ]],
        ])->assertOk();

        // The entrance exam FK restricts deletion of the referenced document.
        // Replacing the scorecard must re-point the exam instead of failing.
        $secondId = $this->post("/api/applicant/applications/{$this->application->id}/documents", [
            'document_type' => 'entrance_scorecard',
            'file' => UploadedFile::fake()->create('scorecard-new.pdf', 120, 'application/pdf'),
        ])->assertCreated()->json('document.id');

        $this->assertDatabaseMissing('admission_application_documents', ['id' => $firstId]);
        $this->assertDatabaseHas('admission_application_entrance_exams', [
            'institution_id' => $this->institution->id,
            'application_id' => $this->application->id,
            'exam_name' => 'JEE Main',
            'scorecard_document_id' => $secondId,
        ]);
    }

    public function test_submission_recognises_a_previously_uploaded_marksheet_after_reload(): void
    {
        $this->addDocumentField('marksheet_10th', '10th Marksheet / Transcript', true);
        DB::table('admission_form_fields')->where('field_key', 'photograph')->update(['is_required' => false]);
        $this->saveDeclaration();

        DB::table('admission_application_qualifications')->insert([
            'institution_id' => $this->institution->id,
            'application_id' => $this->application->id,
            'qualification_level' => 'secondary',
            'qualification_name' => 'Class X',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $documentId = $this->post("/api/applicant/applications/{$this->application->id}/documents", [
            'document_type' => 'marksheet_10th',
            'file' => UploadedFile::fake()->create('10th-marksheet.pdf', 100, 'application/pdf'),
        ])->assertCreated()->json('document.id');

        // Simulate the applicant reloading the page before submitting.
        $this->getJson("/api/applicant/applications/{$this->application->id}/form")
            ->assertOk()
            ->assertJsonPath('documents.0.id', $documentId);

        $this->postJson("/api/applicant/applications/{$this->application->id}/submit", [
            'declaration_accepted' => true,
        ])->assertOk()->assertJsonPath('application.status', 'under_review');
    }

    public function test_submission_rejects_a_document_whose_stored_file_is_missing(): void
    {
        $this->saveDeclaration();

        DB::table('admission_application_qualifications')->insert([
            'institution_id' => $this->institution->id,
            'application_id' => $this->application->id,
            'qualification_level' => 'higher_secondary',
            'qualification_name' => 'Class XII',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $documentId = $this->post("/api/applicant/applications/{$this->application->id}/documents", [
            'document_type' => 'photograph',
            'file' => UploadedFile::fake()->create('photo.jpg', 100, 'image/jpeg'),
        ])->assertCreated()->json('document.id');

        $document = DB::table('admission_application_documents')->find($documentId);
        Storage::disk('private')->delete($document->storage_key);

        $this->postJson("/api/applicant/applications/{$this->application->id}/submit", [
            'declaration_accepted' => true,
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['documents.photograph']);

        $this->assertDatabaseHas('applications', [
            'id' => $this->application->id,
            'status' => 'draft',
        ]);
    }

    public function test_document_extraction_returns_reviewable_suggestions(): void
    {
        $this->addDocumentField('marksheet_10th', '10th Marksheet / Transcript');
        Config::set('services.nvidia.api_key', 'test-nvidia-key');
        Config::set('services.nvidia.base_url', 'https://integrate.api.nvidia.com/v1');
        Config::set('services.nvidia.document_extraction_model', 'nvidia/test-vl');
        Http::fake([
            'https://integrate.api.nvidia.com/v1/chat/completions' => Http::response([
                'choices' => [[
                    'message' => ['content' => json_encode([
                        'full_name' => 'Aarav Sharma',
                        'first_name' => 'Aarav',
                        'last_name' => 'Sharma',
                        'date_of_birth' => '2007-04-12',
                        'board_or_university' => 'CBSE',
                        'passing_year' => 2025,
                        'maximum_marks' => 500,
                        'marks_obtained' => 456,
                        'percentage' => 91.2,
                        'subjects' => [
                            ['subject_name' => 'Mathematics', 'maximum_marks' => 100, 'marks_obtained' => 95],
                            ['subject_name' => '', 'maximum_marks' => 100, 'marks_obtained' => 90],
                        ],
                    ])],
                ]],
            ]),
        ]);

        $documentId = $this->post("/api/applicant/applications/{$this->application->id}/documents", [
            'document_type' => 'marksheet_10th',
            'file' => UploadedFile::fake()->image('10th-marksheet.jpg', 600, 800),
        ])->assertCreated()->json('document.id');

        // The applicant must review/correct the suggestions before saving them;
        // extraction itself never writes to the application tables.
        $this->postJson("/api/applicant/applications/{$this->application->id}/documents/{$documentId}/extract")
            ->assertOk()
            ->assertJsonPath('extraction.document_type', 'marksheet_10th')
            ->assertJsonPath('extraction.first_name', 'Aarav')
            ->assertJsonPath('extraction.date_of_birth', '2007-04-12')
            ->assertJsonPath('extraction.board_or_university', 'CBSE')
            ->assertJsonPath('extraction.subjects.0.subject_name', 'Mathematics')
            ->assertJsonCount(1, 'extraction.subjects');

        $this->assertDatabaseCount('admission_application_qualifications', 0);
        $this->assertDatabaseCount('admission_application_answers', 0);
    }

    public function test_document_extraction_rejects_another_applicants_document(): void
    {
        $this->addDocumentField('marksheet_10th', '10th Marksheet / Transcript');
        $documentId = $this->post("/api/applicant/applications/{$this->application->id}/documents", [
            'document_type' => 'marksheet_10th',
            'file' => UploadedFile::fake()->create('10th-marksheet.jpg', 100, 'image/jpeg'),
        ])->assertCreated()->json('document.id');

        $otherApplicant = AdmissionApplicant::create([
            'institution_id' => $this->institution->id,
            'full_name' => 'Other Applicant',
            'email' => 'other@example.test',
            'normalized_email' => 'other@example.test',
            'mobile' => '9000000000',
            'email_verified_at' => now(),
            'status' => 'active',
            'password' => 'StrongPass@123',
        ]);
        Sanctum::actingAs($otherApplicant, ['applicant']);

        $this->postJson("/api/applicant/applications/{$this->application->id}/documents/{$documentId}/extract")
            ->assertNotFound();
    }

    public function test_applicant_can_save_and_reload_entrance_exam_details(): void
    {
        $response = $this->putJson("/api/applicant/applications/{$this->application->id}/entrance-exams", [
            'entrance_exams' => [[
                'exam_name' => 'JEE Main',
                'exam_year' => '2026',
                'registration_number' => 'JEE-TEST-001',
                'roll_number' => '123456',
                'score' => 185,
                'maximum_score' => 300,
                'percentile' => 97.25,
                'rank' => 12500,
            ]],
        ]);

        $response->assertOk();

        $this->assertDatabaseHas('admission_application_entrance_exams', [
            'institution_id' => $this->institution->id,
            'application_id' => $this->application->id,
            'exam_name' => 'JEE Main',
            'score' => 185,
            'maximum_score' => 300,
            'percentile' => 97.25,
            'rank' => 12500,
        ]);

        $this->getJson("/api/applicant/applications/{$this->application->id}/form")
            ->assertOk()
            ->assertJsonPath('entrance_exams.0.exam_name', 'JEE Main')
            ->assertJsonPath('entrance_exams.0.percentile', 97.25);
    }


}
