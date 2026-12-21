<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * Seeds a published standard admission form for each existing admission intake.
 * Idempotent: safe to run repeatedly in local/demo environments.
 *
 * This is a baseline form definition. Institutions can customize later through
 * versioned form configuration; this seeder does not create applicant accounts.
 */
class AdmissionFormSeeder extends Seeder
{
    public function run(): void
    {
        $intakes = DB::table('admission_intakes')->get();

        $sections = [
            ['key' => 'documents', 'title' => 'Documents and AI-Assisted Extraction', 'order' => 1, 'required' => true],
            ['key' => 'personal', 'title' => 'Personal Details', 'order' => 2, 'required' => true],
            ['key' => 'contact', 'title' => 'Contact and Address', 'order' => 3, 'required' => true],
            ['key' => 'guardian', 'title' => 'Parent / Guardian Details', 'order' => 4, 'required' => false],
            ['key' => 'category', 'title' => 'Category and Special Provisions', 'order' => 5, 'required' => false],
            ['key' => 'academic', 'title' => 'Academic Qualifications and Subject-wise Marks', 'order' => 6, 'required' => true],
            ['key' => 'entrance', 'title' => 'Entrance Examination Details', 'order' => 7, 'required' => false],
            ['key' => 'programme', 'title' => 'Programme and Admission Details', 'order' => 8, 'required' => true],
            ['key' => 'experience', 'title' => 'Work Experience', 'order' => 9, 'required' => false],
            ['key' => 'research', 'title' => 'Research Details', 'order' => 10, 'required' => false],
            ['key' => 'declarations', 'title' => 'Declarations and Consent', 'order' => 11, 'required' => true],
        ];

        $fields = [
            'programme' => [
                ['programme_code', 'Programme', 'text', true],
                ['admission_category', 'Admission Category / Quota', 'text', false],
            ],
            'personal' => [
                ['first_name', 'First Name', 'text', true],
                ['middle_name', 'Middle Name', 'text', false],
                ['last_name', 'Last Name', 'text', true],
                ['full_name_as_document', 'Name as per Official Document', 'text', false],
                ['date_of_birth', 'Date of Birth', 'date', true],
                ['gender', 'Gender', 'select', false],
                ['nationality', 'Nationality', 'text', true],
                ['category', 'Category', 'select', true],
            ],
            'contact' => [
                ['email', 'Email Address', 'email', true],
                ['mobile', 'Mobile Number', 'phone', true],
                ['alternate_mobile', 'Alternate Mobile Number', 'phone', false],
                ['correspondence_address', 'Correspondence Address', 'textarea', true],
                ['permanent_address', 'Permanent Address', 'textarea', false],
                ['city', 'City / Town', 'text', true],
                ['state', 'State / Province', 'text', true],
                ['postal_code', 'PIN / Postal Code', 'text', true],
                ['country', 'Country', 'text', true],
            ],
            'guardian' => [
                ['father_name', "Father's Name", 'text', false],
                ['mother_name', "Mother's Name", 'text', false],
                ['guardian_name', 'Guardian Name', 'text', false],
                ['guardian_relationship', 'Guardian Relationship', 'text', false],
                ['guardian_mobile', 'Parent / Guardian Mobile', 'phone', false],
                ['family_income', 'Annual Family Income', 'number', false],
            ],
            'category' => [
                ['reservation_category', 'Reservation Category', 'select', false],
                ['special_quota', 'Special Quota / Provision', 'text', false],
                ['disability_declaration', 'Disability / Assistance Declaration', 'boolean', false],
            ],
            // Academic qualification data is captured in the dedicated
            // admission_application_qualifications and qualification_subjects tables.
            'academic' => [],
            // Entrance exam results are stored in admission_application_entrance_exams.
            'entrance' => [],
            'experience' => [
                ['employer_name', 'Employer / Organization', 'text', false],
                ['designation', 'Designation', 'text', false],
                ['experience_start_date', 'Start Date', 'date', false],
                ['experience_end_date', 'End Date', 'date', false],
                ['experience_description', 'Experience Description', 'textarea', false],
            ],
            'research' => [
                ['research_area', 'Proposed Research Area', 'textarea', false],
                ['research_title', 'Proposed Research Title', 'text', false],
                ['research_synopsis', 'Research Synopsis', 'textarea', false],
                ['research_publications', 'Publications / Research Experience', 'textarea', false],
                ['research_exam_details', 'NET / JRF / GATE or Other Exam Details', 'textarea', false],
            ],
            'documents' => [
                ['marksheet_10th', '10th Marksheet / Transcript', 'file', true],
                ['marksheet_12th', '12th / Qualifying Examination Marksheet', 'file', true],
                ['entrance_scorecard', 'Entrance Examination Scorecard (if applicable)', 'file', false],
                ['category_certificate', 'Caste / Category Certificate (if applicable)', 'file', false],
                ['photograph', 'Recent Photograph', 'file', true],
                ['signature', 'Applicant Signature', 'file', false],
                ['identity_proof', 'Identity Proof', 'file', false],
                ['date_of_birth_proof', 'Additional Date of Birth Proof', 'file', false],
                ['academic_certificates', 'Other Academic Marksheets / Certificates', 'file', false],
                ['research_proposal', 'Research Proposal / Synopsis', 'file', false],
                ['experience_certificate', 'Experience Certificate', 'file', false],
                ['other_documents', 'Other Supporting Documents', 'file', false],
            ],
            'declarations' => [
                ['information_declaration', 'Declaration of Correct Information', 'boolean', true],
                ['privacy_notice_acknowledgement', 'Privacy Notice Acknowledgement', 'boolean', true],
                ['admission_rules_acknowledgement', 'Admission Rules Acknowledgement', 'boolean', true],
            ],
        ];

        foreach ($intakes as $intake) {
            $programme = DB::table('programmes')->where('institution_id', $intake->institution_id)->where('id', $intake->programme_id)->first();
            $programmeText = strtolower(($programme->code ?? '') . ' ' . ($programme->name ?? ''));
            $isBtech = str_contains($programmeText, 'b.tech')
                || str_contains($programmeText, 'btech')
                || str_contains($programmeText, 'bachelor of technology');
            $admissionLevel = (str_contains($programmeText, 'phd') || str_contains($programmeText, 'doctoral') || str_contains($programmeText, 'doctor of philosophy')) ? 'PHD' : (($programme->level ?? 'UG') === 'PG' ? 'PG' : 'UG');
            $templateCode = 'INTAKE-' . $intake->id . '-STANDARD';
            DB::table('admission_form_templates')->updateOrInsert(
                ['institution_id' => $intake->institution_id, 'code' => $templateCode],
                [
                    'programme_id' => $intake->programme_id,
                    'admission_level' => $admissionLevel,
                    'intake_id' => $intake->id,
                    'name' => 'Standard Admission Form - ' . $intake->name,
                    'description' => 'Common admission form baseline. Configure requirements for the programme and intake.',
                    'status' => 'published',
                    'updated_at' => now(),
                    'created_at' => now(),
                ]
            );

            $templateId = DB::table('admission_form_templates')
                ->where('institution_id', $intake->institution_id)
                ->where('code', $templateCode)
                ->value('id');

            $latestVersion = DB::table('admission_form_versions')
                ->where('institution_id', $intake->institution_id)
                ->where('template_id', $templateId)
                ->orderByDesc('version_number')
                ->first();

            if (!$latestVersion) {
                $versionId = DB::table('admission_form_versions')->insertGetId([
                    'institution_id' => $intake->institution_id,
                    'template_id' => $templateId,
                    'version_number' => 1,
                    'status' => 'published',
                    'published_at' => now(),
                    'published_by' => null,
                    'updated_at' => now(),
                    'created_at' => now(),
                ]);
            } elseif ($latestVersion->status === 'draft') {
                // Re-running the seeder refreshes its existing draft, never a published version.
                $versionId = $latestVersion->id;
            } else {
                // Preserve the published form. Seed the new defaults into a reviewable draft.
                $versionId = DB::table('admission_form_versions')->insertGetId([
                    'institution_id' => $intake->institution_id,
                    'template_id' => $templateId,
                    'version_number' => $latestVersion->version_number + 1,
                    'status' => 'draft',
                    'published_at' => null,
                    'published_by' => null,
                    'updated_at' => now(),
                    'created_at' => now(),
                ]);
            }

            foreach ($sections as $section) {
                $sectionVisible = !(($admissionLevel === 'UG' && in_array($section['key'], ['experience', 'research'], true)) || ($admissionLevel === 'PG' && $section['key'] === 'research'));
                DB::table('admission_form_sections')->updateOrInsert(
                    ['form_version_id' => $versionId, 'section_key' => $section['key']],
                    [
                        'institution_id' => $intake->institution_id,
                        'title' => $section['title'],
                        'description' => null,
                        'sort_order' => $section['order'],
                        'is_visible' => $sectionVisible,
                        'is_required' => $section['required'],
                        'updated_at' => now(),
                        'created_at' => now(),
                    ]
                );

                $sectionId = DB::table('admission_form_sections')
                    ->where('form_version_id', $versionId)
                    ->where('section_key', $section['key'])
                    ->value('id');

                if (in_array($section['key'], ['academic', 'entrance'], true)) {
                    $legacyFieldKeys = $section['key'] === 'academic'
                        ? [
                            'qualification_level', 'qualification_name', 'board_university',
                            'passing_year', 'result_status', 'marks_obtained', 'maximum_marks',
                            'percentage_or_cgpa', 'subjects_stream',
                        ]
                        : [
                            'entrance_exam_name', 'entrance_exam_year', 'entrance_roll_number',
                            'entrance_score', 'entrance_percentile', 'entrance_rank',
                        ];
                    DB::table('admission_form_fields')
                        ->where('institution_id', $intake->institution_id)
                        ->where('section_id', $sectionId)
                        ->whereIn('field_key', $legacyFieldKeys)
                        ->delete();
                }

                foreach (($fields[$section['key']] ?? []) as $position => $field) {
                    DB::table('admission_form_fields')->updateOrInsert(
                        ['section_id' => $sectionId, 'field_key' => $field[0]],
                        [
                            'institution_id' => $intake->institution_id,
                            'label' => $field[1],
                            'field_type' => $field[2],
                            'help_text' => match ($field[0]) {
                                'marksheet_10th' => 'Used to suggest your date of birth and secondary qualification details. Verify every extracted value.',
                                'marksheet_12th' => 'Used to suggest qualifying examination totals and subject-wise marks. Verify every extracted value.',
                                'entrance_scorecard' => 'Optional. AI extraction is a suggestion only; confirm the score, percentile and rank.',
                                'category_certificate' => 'Optional. The category dropdown can be suggested from the certificate; verify the certificate and applicable category.',
                                default => null,
                            },
                            'validation_rules' => null,
                            'visibility_rule' => null,
                            'is_required' => $field[3],
                            'is_visible' => true,
                            'is_applicant_editable' => !in_array($field[0], ['programme_code', 'email', 'mobile'], true),
                            'is_sensitive' => in_array($field[0], ['category', 'reservation_category', 'disability_declaration', 'family_income'], true),
                            'sort_order' => $position + 1,
                            'updated_at' => now(),
                            'created_at' => now(),
                        ]
                    );

                    $fieldId = DB::table('admission_form_fields')
                        ->where('section_id', $sectionId)
                        ->where('field_key', $field[0])
                        ->value('id');

                    $optionSets = [
                        'gender' => [
                            ['male', 'Male'], ['female', 'Female'], ['other', 'Other'], ['prefer_not_to_say', 'Prefer not to say'],
                        ],
                        'category' => [
                            ['general', 'General'], ['obc', 'OBC'], ['sc', 'SC'], ['st', 'ST'], ['ews', 'EWS'], ['other', 'Other'],
                        ],
                        'reservation_category' => [
                            ['general', 'General'], ['obc', 'OBC'], ['sc', 'SC'], ['st', 'ST'], ['ews', 'EWS'], ['other', 'Other'],
                        ],
                        'result_status' => [
                            ['passed', 'Passed'], ['appearing', 'Appearing'], ['awaited', 'Result Awaited'], ['failed', 'Failed'],
                        ],
                        // Keep these values aligned with saveQualifications() validation.
                        'qualification_level' => [
                            ['secondary', 'Secondary / 10th'],
                            ['higher_secondary', 'Higher Secondary / 12th'],
                            ['diploma', 'Diploma'],
                            ['undergraduate', 'Undergraduate'],
                            ['postgraduate', 'Postgraduate'],
                            ['doctorate', 'Doctorate'],
                            ['other', 'Other'],
                        ],
                    ];

                    foreach (($optionSets[$field[0]] ?? []) as $optionOrder => $option) {
                        DB::table('admission_form_field_options')->updateOrInsert(
                            ['field_id' => $fieldId, 'option_value' => $option[0]],
                            [
                                'institution_id' => $intake->institution_id,
                                'option_label' => $option[1],
                                'sort_order' => $optionOrder + 1,
                                'is_active' => true,
                                'updated_at' => now(),
                                'created_at' => now(),
                            ]
                        );
                    }
                }
            }
        }
    }
}
