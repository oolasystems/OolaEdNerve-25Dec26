<?php

namespace Tests\Feature;

use App\BulkData\BulkDataFileService;
use App\BulkData\BulkDataRegistry;
use App\BulkData\Definitions\AdmissionApplicantBulkDefinition;
use App\Models\AcademicSession;
use App\Models\AdmissionApplicant;
use App\Models\AdmissionIntake;
use App\Models\Application;
use App\Models\Faculty;
use App\Models\Institution;
use App\Models\Subject;
use App\Models\Programme;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use PhpOffice\PhpSpreadsheet\IOFactory;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Tests\TestCase;

class BulkDataManagementTest extends TestCase
{
    use RefreshDatabase;

    private Institution $institutionA;
    private Institution $institutionB;
    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();
        $this->institutionA = $this->institution('BDA', 'Bulk Data A');
        $this->institutionB = $this->institution('BDB', 'Bulk Data B');
        $adminRole = Role::create(['code' => 'institution_admin', 'name' => 'Institution Administrator', 'status' => 'active']);
        $this->artisan('db:seed', ['--class' => 'PermissionSeeder']);
        $this->admin = User::create([
            'account_type' => 'institution',
            'institution_id' => $this->institutionA->id,
            'name' => 'Bulk Admin',
            'email' => 'bulk.admin@example.test',
            'password' => Hash::make('StrongPass@123'),
            'status' => 'active',
        ]);
        DB::table('user_role_assignments')->insert([
            'institution_id' => $this->institutionA->id,
            'user_id' => $this->admin->id,
            'role_id' => $adminRole->id,
            'academic_unit_id' => null,
            'is_primary' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        Sanctum::actingAs($this->admin);
    }

    private function institution(string $code, string $name): Institution
    {
        return Institution::create(['code' => $code, 'name' => $name, 'slug' => strtolower($code), 'institution_type' => 'university', 'country' => 'India', 'status' => 'active']);
    }

    public function test_registry_exposes_all_bulk_data_resources(): void
    {
        $response = $this->getJson('/api/bulk-data/resources')->assertOk();
        $keys = collect($response->json('data'))->pluck('key')->all();
        $this->assertEqualsCanonicalizing([
            'faculties',
            'schools',
            'academic_units',
            'programmes',
            'subjects',
            'programme_course_structures',
            'admission_applicants',
        ], $keys);
    }

    public function test_faculty_import_requires_preview_and_confirmation_and_is_audited(): void
    {
        $file = UploadedFile::fake()->createWithContent('faculties.csv', "code,name,status\nSCI,Faculty of Science,active\n");
        $preview = $this->post('/api/bulk-data/faculties/preview', ['file' => $file])->assertOk()->json('data');
        $this->assertSame(1, $preview['valid_rows']);
        $this->assertDatabaseMissing('faculties', ['institution_id' => $this->institutionA->id, 'code' => 'SCI']);
        $this->postJson('/api/bulk-data/imports/' . $preview['import_id'] . '/confirm')->assertOk()->assertJsonPath('data.imported_rows', 1);
        $this->assertDatabaseHas('faculties', ['institution_id' => $this->institutionA->id, 'code' => 'SCI']);
        $this->assertDatabaseHas('audit_logs', ['institution_id' => $this->institutionA->id, 'event' => 'academic.bulk_data.imported', 'subject_type' => 'Faculty']);
    }

    public function test_reference_codes_cannot_cross_institution_boundaries(): void
    {
        Faculty::create(['institution_id' => $this->institutionB->id, 'code' => 'OTHER', 'name' => 'Foreign Faculty', 'status' => 'active']);
        $file = UploadedFile::fake()->createWithContent('schools.csv', "faculty_code,code,name,status\nOTHER,SOCS,School of Computing,active\n");
        $response = $this->post('/api/bulk-data/schools/preview', ['file' => $file])->assertOk();
        $this->assertSame(0, $response->json('data.valid_rows'));
        $this->assertSame(1, $response->json('data.invalid_rows'));
        $this->assertDatabaseMissing('schools', ['institution_id' => $this->institutionA->id, 'code' => 'SOCS']);
    }


    public function test_curriculum_import_supports_same_subject_in_different_groups_and_semesters(): void
    {
        $programme = Programme::create([
            'institution_id' => $this->institutionA->id,
            'code' => 'BTECHCSE',
            'name' => 'B.Tech Computer Science',
            'level' => 'UG',
            'duration_semesters' => 8,
            'status' => 'active',
        ]);
        $subject = Subject::create([
            'institution_id' => $this->institutionA->id,
            'code' => '230GMAB03_01',
            'name' => 'Linear Algebra',
            'credits' => 3,
            'subject_type' => 'theory',
            'status' => 'active',
        ]);

        $csv = "programme_code,subject_code,semester,entry_type,curriculum_code,lecture_hours,tutorial_hours,practical_hours,experiential_hours,theory_marks,practical_marks,oral_marks,duration_weeks,requirement_type,position,credit_override,teaching_hours,status\n"
            . "BTECHCSE,230GMAB03_01,1,regular,GROUP_A,2,1,0,0,100,,,,core,1,,,active\n"
            . "BTECHCSE,230GMAB03_01,2,regular,GROUP_B,2,1,0,0,100,,,,core,1,,,active\n";

        $file = UploadedFile::fake()->createWithContent('group-curricula.csv', $csv);
        $preview = $this->post('/api/bulk-data/programme_course_structures/preview', ['file' => $file])
            ->assertOk()
            ->json('data');

        $this->assertSame(2, $preview['valid_rows']);
        $this->assertSame(0, $preview['invalid_rows']);

        $this->postJson('/api/bulk-data/imports/' . $preview['import_id'] . '/confirm')
            ->assertOk()
            ->assertJsonPath('data.imported_rows', 2);

        $this->assertDatabaseHas('programme_subjects', [
            'institution_id' => $this->institutionA->id,
            'programme_id' => $programme->id,
            'subject_id' => $subject->id,
            'semester' => 1,
            'curriculum_code' => 'GROUP_A',
        ]);
        $this->assertDatabaseHas('programme_subjects', [
            'institution_id' => $this->institutionA->id,
            'programme_id' => $programme->id,
            'subject_id' => $subject->id,
            'semester' => 2,
            'curriculum_code' => 'GROUP_B',
        ]);
        $this->assertSame(1, \App\Models\Subject::whereKey($subject->id)->count());
    }

    public function test_curriculum_import_rejects_duplicate_subject_mapping_within_same_group(): void
    {
        Programme::create([
            'institution_id' => $this->institutionA->id,
            'code' => 'BTECHCSE',
            'name' => 'B.Tech Computer Science',
            'level' => 'UG',
            'duration_semesters' => 8,
            'status' => 'active',
        ]);
        Subject::create([
            'institution_id' => $this->institutionA->id,
            'code' => 'MATH101',
            'name' => 'Mathematics',
            'credits' => 3,
            'subject_type' => 'theory',
            'status' => 'active',
        ]);

        $csv = "programme_code,subject_code,semester,entry_type,curriculum_code,lecture_hours,tutorial_hours,practical_hours,experiential_hours,theory_marks,practical_marks,oral_marks,duration_weeks,requirement_type,position,credit_override,teaching_hours,status\n"
            . "BTECHCSE,MATH101,1,regular,GROUP_A,0,0,0,0,,,,,core,1,,,active\n"
            . "BTECHCSE,MATH101,2,regular,GROUP_A,0,0,0,0,,,,,core,2,,,active\n";
        $file = UploadedFile::fake()->createWithContent('duplicate-group.csv', $csv);
        $preview = $this->post('/api/bulk-data/programme_course_structures/preview', ['file' => $file])
            ->assertOk()
            ->json('data');

        $this->assertSame(1, $preview['valid_rows']);
        $this->assertSame(1, $preview['invalid_rows']);
        $this->assertStringContainsString('Duplicate row', $preview['errors'][0]['messages'][0]);
    }
    public function test_edited_preview_is_revalidated_and_the_edited_values_are_imported(): void
    {
        $file = UploadedFile::fake()->createWithContent(
            'faculties.csv',
            "code,name,status\nEDIT,Original Faculty,active\n"
        );

        $preview = $this->post('/api/bulk-data/faculties/preview', ['file' => $file])
            ->assertOk()
            ->json('data');

        $updated = $this->putJson('/api/bulk-data/imports/'.$preview['import_id'].'/preview', [
            'rows' => [[
                'row' => 2,
                'data' => ['code' => 'EDIT', 'name' => 'Corrected Faculty Name', 'status' => 'active'],
            ]],
        ])->assertOk()->json('data');

        $this->assertSame(1, $updated['valid_rows']);
        $this->postJson('/api/bulk-data/imports/'.$preview['import_id'].'/confirm')->assertOk();
        $this->assertDatabaseHas('faculties', [
            'institution_id' => $this->institutionA->id,
            'code' => 'EDIT',
            'name' => 'Corrected Faculty Name',
        ]);
    }

    public function test_existing_record_codes_are_rejected_before_commit(): void
    {
        Faculty::create(['institution_id' => $this->institutionA->id, 'code' => 'SCI', 'name' => 'Existing', 'status' => 'active']);
        $file = UploadedFile::fake()->createWithContent('faculties.csv', "code,name,status\nSCI,Duplicate,active\n");
        $response = $this->post('/api/bulk-data/faculties/preview', ['file' => $file])->assertOk();
        $this->assertSame(0, $response->json('data.valid_rows'));
        $this->assertSame(1, $response->json('data.invalid_rows'));
    }

    public function test_course_structure_pdf_template_is_a_real_pdf_download(): void
    {
        $response = $this->get('/api/bulk-data/programme_course_structures/template?format=pdf')
            ->assertOk()
            ->assertHeader('content-type', 'application/pdf');

        $this->assertStringStartsWith('%PDF-', $response->getContent());
    }

    public function test_api_routes_file_has_no_utf8_byte_order_mark_that_corrupts_xlsx_downloads(): void
    {
        // Any output before the route response (a BOM at the top of api.php)
        // corrupts binary downloads such as the xlsx template and export.
        $prefix = (string) file_get_contents(base_path('routes/api.php'), false, null, 0, 3);
        $this->assertSame('<?p', $prefix);
    }

    public function test_admission_applicant_xlsx_template_contains_import_sheets_and_example_row(): void
    {
        $this->admissionFixtures();
        $definition = app(AdmissionApplicantBulkDefinition::class);

        $response = $this->get('/api/bulk-data/admission_applicants/template?format=xlsx')->assertOk();
        $this->assertInstanceOf(BinaryFileResponse::class, $response->baseResponse);
        $this->assertStringContainsString(
            'spreadsheetml.sheet',
            (string) $response->headers->get('content-type')
        );

        $path = $response->baseResponse->getFile()->getPathname();
        $this->assertFileExists($path);

        $spreadsheet = IOFactory::createReader('Xlsx')->load($path);

        $this->assertSame(
            ['Import Template', 'Instructions', 'Reference Data'],
            $spreadsheet->getSheetNames()
        );

        $rows = $spreadsheet->getSheetByName('Import Template')->toArray(null, true, true, false);
        $headers = array_keys($definition->columns());
        $this->assertSame($headers, array_map('strval', $rows[0]));

        $example = $definition->exampleRow();
        foreach ($headers as $index => $header) {
            $this->assertSame(
                (string) ($example[$header] ?? ''),
                (string) ($rows[1][$index] ?? ''),
                "Example value mismatch for {$header}."
            );
        }

        $instructions = $spreadsheet->getSheetByName('Instructions')->toArray(null, true, true, false);
        $this->assertSame(['Column', 'Label', 'Required', 'Type', 'Description'], $instructions[0]);
        $this->assertContains('application_number', array_column($instructions, 0));
        $this->assertContains('Application Number', array_column($instructions, 1));

        $reference = $spreadsheet->getSheetByName('Reference Data')->toArray(null, true, true, false);
        $referenceText = implode("\n", array_map(
            static fn ($row): string => implode(' ', array_map('strval', $row)),
            $reference
        ));
        $this->assertStringContainsString('application_statuses', $referenceText);
        $this->assertStringContainsString('under_review', $referenceText);
        $this->assertStringContainsString('entrance_result_statuses', $referenceText);
        $this->assertStringContainsString('not_appeared', $referenceText);

        $spreadsheet->disconnectWorksheets();
        @unlink($path);
    }

    public function test_admission_applicant_xlsx_export_returns_importable_workbook(): void
    {
        $this->admissionFixtures();
        $definition = app(AdmissionApplicantBulkDefinition::class);
        $example = $definition->exampleRow();
        $definition->importRow($example, $this->admin);

        $response = $this->get('/api/bulk-data/admission_applicants/export?format=xlsx')->assertOk();
        $this->assertInstanceOf(BinaryFileResponse::class, $response->baseResponse);
        $this->assertStringContainsString(
            'spreadsheetml.sheet',
            (string) $response->headers->get('content-type')
        );

        $path = $response->baseResponse->getFile()->getPathname();
        $this->assertFileExists($path);

        $spreadsheet = IOFactory::createReader('Xlsx')->load($path);
        $rows = $spreadsheet->getSheetByName('Export')->toArray(null, true, true, false);

        $headers = array_keys($definition->columns());
        $this->assertSame($headers, array_map('strval', $rows[0]));
        $this->assertCount(2, $rows, 'Export should contain the header row and one data row.');

        $exported = array_combine($headers, array_map('strval', $rows[1]));
        $this->assertSame($example['application_number'], $exported['application_number']);
        $this->assertSame($example['programme_code'], $exported['programme_code']);
        $this->assertSame($example['email'], $exported['email']);
        $this->assertSame($example['qualification_name'], $exported['qualification_name']);
        $this->assertSame((string) $example['marks_obtained'], $exported['marks_obtained']);
        $this->assertSame($example['entrance_exam_name'], $exported['entrance_exam_name']);

        $spreadsheet->disconnectWorksheets();
        @unlink($path);
    }

    public function test_admission_applicant_csv_template_matches_the_xlsx_columns(): void
    {
        $this->admissionFixtures();
        $definition = app(AdmissionApplicantBulkDefinition::class);

        $response = $this->get('/api/bulk-data/admission_applicants/template?format=csv')->assertOk();
        $this->assertStringContainsString('text/csv', (string) $response->headers->get('content-type'));

        $lines = $this->csvLines($response->streamedContent());
        $this->assertCount(2, $lines);
        $this->assertSame(array_keys($definition->columns()), $lines[0]);

        $example = $definition->exampleRow();
        foreach (array_keys($definition->columns()) as $index => $header) {
            $expected = (string) ($example[$header] ?? '');
            // The CSV writer prefixes formula-like values (for example "+91") with
            // an apostrophe to prevent spreadsheet formula injection.
            if (preg_match('/^[\s]*[=+@\-]/u', $expected)) {
                $expected = "'" . $expected;
            }

            $this->assertSame(
                $expected,
                (string) ($lines[1][$index] ?? ''),
                "CSV example value mismatch for {$header}."
            );
        }
    }

    public function test_admission_applicant_csv_export_returns_one_row_per_application(): void
    {
        $this->admissionFixtures();
        $definition = app(AdmissionApplicantBulkDefinition::class);
        $example = $definition->exampleRow();
        $definition->importRow($example, $this->admin);

        $response = $this->get('/api/bulk-data/admission_applicants/export?format=csv')->assertOk();
        $this->assertStringContainsString('text/csv', (string) $response->headers->get('content-type'));

        $lines = $this->csvLines($response->streamedContent());
        $headers = array_keys($definition->columns());
        $this->assertCount(2, $lines);
        $this->assertSame($headers, $lines[0]);

        $exported = array_combine($headers, $lines[1]);
        $this->assertSame($example['application_number'], $exported['application_number']);
        $this->assertSame($example['email'], $exported['email']);
        $this->assertSame($example['programme_code'], $exported['programme_code']);
    }

    public function test_admission_applicant_import_rejects_invalid_reference_values(): void
    {
        $this->admissionFixtures();

        $cases = [
            [['application_status' => 'archived'], 'application_status must be new or under_review'],
            [['entrance_result_status' => 'withheld'], 'entrance_result_status must be valid, pending or not_appeared'],
            [['programme_code' => 'MISSING', 'programme_name' => ''], 'Programme was not found in this institution'],
            [['subject_1_is_core' => 'sometimes'], 'subject_1_is_core must be yes or no'],
        ];

        foreach ($cases as [$overrides, $expectedMessage]) {
            $file = UploadedFile::fake()->createWithContent(
                'admission-applicants.csv',
                $this->admissionCsv($overrides)
            );

            $response = $this->post('/api/bulk-data/admission_applicants/preview', ['file' => $file])
                ->assertOk();

            $this->assertSame(0, $response->json('data.valid_rows'), $expectedMessage);
            $this->assertSame(1, $response->json('data.invalid_rows'), $expectedMessage);

            $messages = implode(' ', array_map(
                static fn (array $error): string => implode(' ', $error['messages']),
                $response->json('data.errors')
            ));
            $this->assertStringContainsString($expectedMessage, $messages);
        }
    }

    public function test_admission_applicant_import_creates_linked_applicant_identity(): void
    {
        $this->admissionFixtures();
        $definition = app(AdmissionApplicantBulkDefinition::class);
        $example = $definition->exampleRow();

        $file = UploadedFile::fake()->createWithContent(
            'admission-applicants.csv',
            $this->admissionCsv()
        );

        $preview = $this->post('/api/bulk-data/admission_applicants/preview', ['file' => $file])
            ->assertOk()
            ->json('data');

        $this->assertSame(1, $preview['valid_rows']);
        $this->assertSame(0, $preview['invalid_rows']);

        $this->postJson('/api/bulk-data/imports/' . $preview['import_id'] . '/confirm')
            ->assertOk()
            ->assertJsonPath('data.imported_rows', 1)
            ->assertJsonPath('data.failed_rows', 0);

        $applicant = AdmissionApplicant::query()
            ->where('institution_id', $this->institutionA->id)
            ->where('normalized_email', mb_strtolower($example['email']))
            ->first();

        $this->assertNotNull($applicant, 'Bulk import must create an institution-scoped applicant identity.');
        $this->assertSame('pending_verification', $applicant->status);

        $application = Application::query()
            ->where('institution_id', $this->institutionA->id)
            ->where('application_number', $example['application_number'])
            ->first();

        $this->assertNotNull($application);
        $this->assertSame($applicant->id, $application->applicant_id, 'Imported application must link to its applicant identity.');
        $this->assertDatabaseHas('admission_application_qualifications', [
            'institution_id' => $this->institutionA->id,
            'application_id' => $application->id,
        ]);
        $this->assertSame(5, DB::table('admission_application_qualification_subjects')
            ->where('institution_id', $this->institutionA->id)
            ->count());
        $this->assertDatabaseHas('admission_application_entrance_exams', [
            'institution_id' => $this->institutionA->id,
            'application_id' => $application->id,
            'exam_name' => $example['entrance_exam_name'],
        ]);
    }

    public function test_backfill_command_links_orphaned_applications_to_new_applicant_identities(): void
    {
        [$programme, $session] = $this->admissionFixtures();
        $intake = AdmissionIntake::query()
            ->where('institution_id', $this->institutionA->id)
            ->where('programme_id', $programme->id)
            ->firstOrFail();

        $application = Application::create([
            'institution_id' => $this->institutionA->id,
            'applicant_id' => null,
            'intake_id' => $intake->id,
            'first_name' => 'Legacy',
            'last_name' => 'Applicant',
            'email' => 'legacy.applicant@example.test',
            'phone' => '9876500000',
            'application_number' => 'LEGACY-0001',
            'status' => 'new',
        ]);

        $this->artisan('admission:backfill-applicant-identities', ['--dry-run' => true])
            ->assertExitCode(0);
        $this->assertNull($application->fresh()->applicant_id, 'Dry run must not modify applications.');
        $this->assertDatabaseCount('admission_applicants', 0);

        $this->artisan('admission:backfill-applicant-identities')->assertExitCode(0);

        $applicant = AdmissionApplicant::query()
            ->where('institution_id', $this->institutionA->id)
            ->where('normalized_email', 'legacy.applicant@example.test')
            ->first();

        $this->assertNotNull($applicant);
        $this->assertSame('pending_verification', $applicant->status);
        $this->assertSame($applicant->id, $application->fresh()->applicant_id);

        // Re-running must be idempotent and must not duplicate identities.
        $this->artisan('admission:backfill-applicant-identities')->assertExitCode(0);
        $this->assertSame(1, AdmissionApplicant::query()->count());
    }

    public function test_admission_applicant_import_rejects_second_application_for_same_programme(): void
    {
        [$programme] = $this->admissionFixtures();
        $intake = AdmissionIntake::query()
            ->where('institution_id', $this->institutionA->id)
            ->where('programme_id', $programme->id)
            ->firstOrFail();

        $definition = app(AdmissionApplicantBulkDefinition::class);
        $row = $definition->exampleRow();

        $applicant = AdmissionApplicant::create([
            'institution_id' => $this->institutionA->id,
            'full_name' => trim($row['first_name'] . ' ' . $row['last_name']),
            'email' => $row['email'],
            'normalized_email' => mb_strtolower($row['email']),
            'mobile' => $row['mobile'],
            'status' => 'pending_verification',
        ]);

        Application::create([
            'institution_id' => $this->institutionA->id,
            'applicant_id' => $applicant->id,
            'intake_id' => $intake->id,
            'first_name' => $row['first_name'],
            'last_name' => $row['last_name'],
            'email' => $row['email'],
            'phone' => $row['mobile'],
            'application_number' => 'EXISTING-0001',
            'status' => 'under_review',
        ]);

        $file = UploadedFile::fake()->createWithContent(
            'admission-applicants.csv',
            $this->admissionCsv()
        );

        $response = $this->post('/api/bulk-data/admission_applicants/preview', ['file' => $file])
            ->assertOk();

        $this->assertSame(0, $response->json('data.valid_rows'));
        $this->assertSame(1, $response->json('data.invalid_rows'));

        $messages = implode(' ', array_map(
            static fn (array $error): string => implode(' ', $error['messages']),
            $response->json('data.errors')
        ));
        $this->assertStringContainsString(
            'This applicant already has an application for this programme.',
            $messages
        );
    }

    public function test_admission_applicant_import_blocks_duplicate_rows_within_one_file(): void
    {
        $this->admissionFixtures();
        $definition = app(AdmissionApplicantBulkDefinition::class);
        $row = $definition->exampleRow();

        $file = UploadedFile::fake()->createWithContent(
            'admission-applicants.csv',
            $this->admissionCsvRows([
                $row,
                array_merge($row, ['application_number' => 'BTCSE-2026-9999']),
            ])
        );

        $preview = $this->post('/api/bulk-data/admission_applicants/preview', ['file' => $file])
            ->assertOk()
            ->json('data');

        // Both rows are individually plausible before the first one is persisted.
        $this->assertSame(2, $preview['valid_rows']);

        $this->postJson('/api/bulk-data/imports/' . $preview['import_id'] . '/confirm')
            ->assertOk()
            ->assertJsonPath('data.imported_rows', 1)
            ->assertJsonPath('data.failed_rows', 1);

        $this->assertSame(1, Application::query()
            ->where('institution_id', $this->institutionA->id)
            ->count());
        $this->assertSame(1, AdmissionApplicant::query()
            ->where('institution_id', $this->institutionA->id)
            ->count());
    }

    private function admissionCsvRows(array $rows): string
    {
        $definition = app(AdmissionApplicantBulkDefinition::class);
        $headers = array_keys($definition->columns());

        $handle = fopen('php://temp', 'r+');
        fputcsv($handle, $headers);
        foreach ($rows as $row) {
            fputcsv($handle, array_map(static fn (string $header) => $row[$header] ?? '', $headers));
        }
        rewind($handle);
        $csv = (string) stream_get_contents($handle);
        fclose($handle);

        return $csv;
    }

    /**
     * @return array{0: Programme, 1: AcademicSession}
     */
    private function admissionFixtures(): array
    {
        $programme = Programme::create([
            'institution_id' => $this->institutionA->id,
            'code' => 'BTCSE',
            'name' => 'B.Tech Computer Science and Engineering',
            'level' => 'UG',
            'duration_semesters' => 8,
            'status' => 'active',
        ]);

        $session = AcademicSession::create([
            'institution_id' => $this->institutionA->id,
            'code' => '2026-27',
            'name' => '2026-27 Session',
            'start_date' => '2026-07-01',
            'end_date' => '2027-06-30',
            'is_active' => true,
            'status' => 'active',
        ]);

        AdmissionIntake::create([
            'institution_id' => $this->institutionA->id,
            'programme_id' => $programme->id,
            'academic_session_id' => $session->id,
            'name' => '2026 B.Tech CSE Intake',
            'open_date' => now()->subDay()->toDateString(),
            'close_date' => now()->addDays(30)->toDateString(),
            'seat_capacity' => 60,
            'status' => 'open',
        ]);

        return [$programme, $session];
    }

    private function admissionCsv(array $overrides = []): string
    {
        $definition = app(AdmissionApplicantBulkDefinition::class);
        $headers = array_keys($definition->columns());
        $row = array_merge($definition->exampleRow(), $overrides);

        $handle = fopen('php://temp', 'r+');
        fputcsv($handle, $headers);
        fputcsv($handle, array_map(static fn (string $header) => $row[$header] ?? '', $headers));
        rewind($handle);
        $csv = (string) stream_get_contents($handle);
        fclose($handle);

        return $csv;
    }

    /**
     * @return array<int, array<int, string>>
     */
    private function csvLines(string $content): array
    {
        $lines = [];
        $handle = fopen('php://temp', 'r+');
        fwrite($handle, $content);
        rewind($handle);
        while (($row = fgetcsv($handle)) !== false) {
            $lines[] = array_map('strval', $row);
        }
        fclose($handle);

        return $lines;
    }

}
