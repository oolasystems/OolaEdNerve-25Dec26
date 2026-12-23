<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use RuntimeException;

/**
 * Creates realistic-looking, entirely fictional admission applications for local
 * demonstration and regression testing.
 */
class AdmissionApplicantsSeeder extends Seeder
{
    private ?string $resolvedSeedPassword = null;

    private const APPLICANTS = [
        [
            'institution' => 'AMU',
            'email' => 'irshadasami@gmail.com',
            'first_name' => 'Aarav',
            'last_name' => 'Khan',
            'dob' => '2007-02-18',
            'gender' => 'male',
            'category' => 'general',
            'mobile' => '9000011001',
            'father_name' => 'Sameer Khan',
            'mother_name' => 'Nazia Khan',
            'address' => 'Civil Lines, Aligarh',
            'city' => 'Aligarh',
            'state' => 'Uttar Pradesh',
            'pin' => '202001',
            'qualification' => 'CBSE Class XII',
            'board' => 'Central Board of Secondary Education',
            'school' => 'City Public School',
            'year' => 2025,
            'percentage' => 88.40,
            'subjects' => 'Physics, Chemistry, Mathematics',
        ],
        [
            'institution' => 'JNU',
            'email' => 'irshadasami@gmail.com',
            'first_name' => 'Ananya',
            'last_name' => 'Sharma',
            'dob' => '2006-11-09',
            'gender' => 'female',
            'category' => 'obc',
            'mobile' => '9000012001',
            'father_name' => 'Rajesh Sharma',
            'mother_name' => 'Meena Sharma',
            'address' => 'Dwarka Sector 12',
            'city' => 'New Delhi',
            'state' => 'Delhi',
            'pin' => '110078',
            'qualification' => 'CBSE Class XII',
            'board' => 'Central Board of Secondary Education',
            'school' => 'Delhi Public School',
            'year' => 2025,
            'percentage' => 91.20,
            'subjects' => 'Physics, Chemistry, Mathematics, Computer Science',
        ],
        [
            'institution' => 'JMI',
            'email' => 'irshadasami@gmail.com',
            'first_name' => 'Zoya',
            'last_name' => 'Siddiqui',
            'dob' => '2007-04-22',
            'gender' => 'female',
            'category' => 'general',
            'mobile' => '9000013001',
            'father_name' => 'Imran Siddiqui',
            'mother_name' => 'Sana Siddiqui',
            'address' => 'Jamia Nagar',
            'city' => 'New Delhi',
            'state' => 'Delhi',
            'pin' => '110025',
            'qualification' => 'ISC Class XII',
            'board' => 'Council for the Indian School Certificate Examinations',
            'school' => 'Springdale School',
            'year' => 2025,
            'percentage' => 89.60,
            'subjects' => 'Physics, Chemistry, Mathematics',
        ],
        [
            'institution' => 'JSPM',
            'email' => 'irshadasami@gmail.com',
            'first_name' => 'Rohan',
            'last_name' => 'Deshmukh',
            'dob' => '2006-08-13',
            'gender' => 'male',
            'category' => 'obc',
            'mobile' => '9000014002',
            'father_name' => 'Vijay Deshmukh',
            'mother_name' => 'Sunita Deshmukh',
            'address' => 'Kothrud',
            'city' => 'Pune',
            'state' => 'Maharashtra',
            'pin' => '411038',
            'qualification' => 'HSC Science',
            'board' => 'Maharashtra State Board of Secondary and Higher Secondary Education',
            'school' => 'Modern Junior College',
            'year' => 2025,
            'percentage' => 86.75,
            'subjects' => 'Physics, Chemistry, Mathematics',
        ],
        [
            'institution' => 'SPPU',
            'email' => 'irshadasami@gmail.com',
            'first_name' => 'Isha',
            'last_name' => 'Kulkarni',
            'dob' => '2007-01-30',
            'gender' => 'female',
            'category' => 'general',
            'mobile' => '9000015001',
            'father_name' => 'Sanjay Kulkarni',
            'mother_name' => 'Madhuri Kulkarni',
            'address' => 'Aundh',
            'city' => 'Pune',
            'state' => 'Maharashtra',
            'pin' => '411007',
            'qualification' => 'HSC Science',
            'board' => 'Maharashtra State Board of Secondary and Higher Secondary Education',
            'school' => 'Fergusson Junior College',
            'year' => 2025,
            'percentage' => 93.10,
            'subjects' => 'Physics, Chemistry, Mathematics, Computer Science',
        ],
    ];

    public function run(): void
    {
        if (!filter_var(config('seeding.seed_users', false), FILTER_VALIDATE_BOOLEAN)) {
            $this->command?->warn(
                'Skipped fictional admission demo data. Set SEED_DEMO_USERS=true in .env, then clear/rebuild Laravel config cache before running.'
            );
            return;
        }

        DB::transaction(function (): void {
            foreach (self::APPLICANTS as $index => $data) {
                $this->seedApplicant($data, $index + 1);
            }
        });
    }

    private function seedApplicant(array $data, int $sequence): void
    {
        $institution = DB::table('institutions')->where('code', $data['institution'])->first();
        if (!$institution) {
            throw new RuntimeException("Demo institution not found: {$data['institution']}");
        }

        $programme = DB::table('programmes')
            ->where('institution_id', $institution->id)
            ->where('code', 'BTCSE')
            ->first();
        if (!$programme) {
            throw new RuntimeException("BTCSE programme missing for {$data['institution']}");
        }

        $intake = DB::table('admission_intakes')
            ->where('institution_id', $institution->id)
            ->where('programme_id', $programme->id)
            ->where('academic_session_id', function ($query) use ($institution) {
                $query->select('id')
                    ->from('academic_sessions')
                    ->where('institution_id', $institution->id)
                    ->where('code', '2026-27')
                    ->limit(1);
            })
            ->first();
        if (!$intake) {
            throw new RuntimeException("2026-27 BTCSE intake missing for {$data['institution']}");
        }

        $template = DB::table('admission_form_templates')
            ->where('institution_id', $institution->id)
            ->where('intake_id', $intake->id)
            ->where('status', 'published')
            ->first();
        $version = $template
            ? DB::table('admission_form_versions')
                ->where('institution_id', $institution->id)
                ->where('template_id', $template->id)
                ->where('status', 'published')
                ->orderByDesc('version_number')
                ->first()
            : null;
        if (!$version) {
            throw new RuntimeException("Published admission form version missing for {$data['institution']}");
        }

        $email = Str::lower($data['email']);
        $applicantId = DB::table('admission_applicants')
            ->where('institution_id', $institution->id)
            ->where('normalized_email', $email)
            ->value('id');

        $applicantValues = [
            'full_name' => trim($data['first_name'] . ' ' . $data['last_name']),
            'email' => $email,
            'normalized_email' => $email,
            'email_verified_at' => now(),
            'mobile_country_code' => '+91',
            'mobile' => $data['mobile'],
            'password' => Hash::make($this->seedPassword()),
            'status' => 'active',
            'updated_at' => now(),
        ];

        if ($applicantId) {
            DB::table('admission_applicants')->where('id', $applicantId)->update($applicantValues);
        } else {
            $applicantId = DB::table('admission_applicants')->insertGetId(
                $applicantValues + ['institution_id' => $institution->id, 'created_at' => now()]
            );
        }

        $applicationNumber = sprintf('DEMO-%s-2026-%04d', $data['institution'], $sequence);
        $applicationId = DB::table('applications')
            ->where('institution_id', $institution->id)
            ->where('application_number', $applicationNumber)
            ->value('id');

        $applicationValues = [
            'applicant_id' => $applicantId,
            'form_version_id' => $version->id,
            'intake_id' => $intake->id,
            'first_name' => $data['first_name'],
            'last_name' => $data['last_name'],
            'father_name' => $data['father_name'],
            'mother_name' => $data['mother_name'],
            'dob' => $data['dob'],
            'gender' => ucfirst($data['gender']),
            'category' => strtoupper($data['category']),
            'nationality' => 'Indian',
            'email' => $email,
            'phone' => $data['mobile'],
            'address_line' => $data['address'],
            'city' => $data['city'],
            'state' => $data['state'],
            'pin_code' => $data['pin'],
            'application_number' => $applicationNumber,
            'status' => 'under_review',
            'updated_at' => now(),
        ];

        if ($applicationId) {
            DB::table('applications')->where('id', $applicationId)->update($applicationValues);
        } else {
            $applicationId = DB::table('applications')->insertGetId(
                $applicationValues + [
                    'institution_id' => $institution->id,
                    'created_at' => now(),
                ]
            );
        }

        $subjectMarks = $this->subjectMarksFor($data, $sequence);
        $maximumMarks = array_sum(array_column($subjectMarks, 'maximum_marks'));
        $marksObtained = array_sum(array_column($subjectMarks, 'marks_obtained'));
        DB::table('admission_application_qualifications')->updateOrInsert(
            ['institution_id' => $institution->id, 'application_id' => $applicationId, 'sort_order' => 0],
            [
                'qualification_level' => 'higher_secondary',
                'qualification_name' => $data['qualification'],
                'board_or_university' => $data['board'],
                'institution_name' => $data['school'],
                'country' => 'India',
                'state' => $data['state'],
                'passing_year' => $data['year'],
                'result_status' => 'passed',
                'maximum_marks' => $maximumMarks,
                'marks_obtained' => $marksObtained,
                'percentage' => $maximumMarks > 0 ? round(($marksObtained / $maximumMarks) * 100, 2) : $data['percentage'],
                'stream_or_subjects' => $data['subjects'],
                'updated_at' => now(),
                'created_at' => now(),
            ]
        );

        $qualificationId = DB::table('admission_application_qualifications')
            ->where('institution_id', $institution->id)
            ->where('application_id', $applicationId)
            ->where('sort_order', 0)
            ->value('id');

        foreach ($subjectMarks as $position => $subjectMark) {
            DB::table('admission_application_qualification_subjects')->updateOrInsert(
                [
                    'institution_id' => $institution->id,
                    'qualification_id' => $qualificationId,
                    'subject_name' => $subjectMark['subject_name'],
                ],
                $subjectMark + [
                    'is_core' => true,
                    'sort_order' => $position + 1,
                    'updated_at' => now(),
                    'created_at' => now(),
                ]
            );
        }

        DB::table('admission_application_entrance_exams')->updateOrInsert(
            [
                'institution_id' => $institution->id,
                'application_id' => $applicationId,
                'exam_name' => 'JEE Main (Demo)',
                'exam_year' => (string) $data['year'],
            ],
            [
                'registration_number' => 'DEMO-JEE-' . $sequence,
                'paper_or_subject' => 'Paper 1',
                'score' => 145 + ($sequence * 7),
                'maximum_score' => 300,
                'score_percentage' => round(((145 + ($sequence * 7)) / 300) * 100, 3),
                'percentile' => 82.500 + ($sequence * 2.125),
                'rank' => 45000 - ($sequence * 2500),
                'result_status' => 'declared',
                'updated_at' => now(),
                'created_at' => now(),
            ]
        );

        $answers = [
            'programme_code' => $programme->code,
            'first_name' => $data['first_name'],
            'last_name' => $data['last_name'],
            'date_of_birth' => $data['dob'],
            'gender' => $data['gender'],
            'nationality' => 'Indian',
            'category' => $data['category'],
            'email' => $email,
            'mobile' => $data['mobile'],
            'correspondence_address' => $data['address'],
            'city' => $data['city'],
            'state' => $data['state'],
            'postal_code' => $data['pin'],
            'country' => 'India',
            'father_name' => $data['father_name'],
            'mother_name' => $data['mother_name'],
            'qualification_level' => 'higher_secondary',
            'qualification_name' => $data['qualification'],
            'board_university' => $data['board'],
            'passing_year' => (string) $data['year'],
            'result_status' => 'passed',
            'percentage_or_cgpa' => (string) $data['percentage'],
            'subjects_stream' => $data['subjects'],
            'information_declaration' => true,
            'privacy_notice_acknowledgement' => true,
            'admission_rules_acknowledgement' => true,
        ];

        foreach ($answers as $fieldKey => $answer) {
            DB::table('admission_application_answers')->updateOrInsert(
                [
                    'institution_id' => $institution->id,
                    'application_id' => $applicationId,
                    'field_key' => $fieldKey,
                ],
                [
                    'form_version_id' => $version->id,
                    'answer_value' => json_encode($answer, JSON_THROW_ON_ERROR),
                    'updated_at' => now(),
                    'created_at' => now(),
                ]
            );
        }
    }

    /**
     * Use the same opt-in demo password policy as the institution user seeder.
     * Configure DEMO_SEED_PASSWORD for a repeatable password; otherwise generate
     * one strong password per seeder run and print it once for the operator.
     */
    private function seedPassword(): string
    {
        if ($this->resolvedSeedPassword !== null) {
            return $this->resolvedSeedPassword;
        }

        $configured = config('seeding.default_password');
        if (is_string($configured) && $configured !== '') {
            $this->resolvedSeedPassword = $configured;

            return $this->resolvedSeedPassword;
        }

        $this->resolvedSeedPassword = Str::random(24);

        return $this->resolvedSeedPassword;
    }

    /**
     * Synthetic subject-level marks for local merit testing.
     * Subject names come from each fictional applicant's declared stream.
     */
    private function subjectMarksFor(array $data, int $sequence): array
    {
        $names = array_values(array_filter(array_map(
            'trim',
            explode(',', (string) $data['subjects'])
        )));

        $normalizedNames = array_map('strtolower', $names);
        $group = in_array('biology', $normalizedNames, true)
            ? 'PCB'
            : (count(array_intersect($normalizedNames, ['accountancy', 'economics', 'business studies'])) > 0
                ? 'COMMERCE'
                : (count(array_intersect($normalizedNames, ['history', 'political science', 'sociology'])) > 0
                    ? 'HUMANITIES'
                    : 'PCM'));

        $marks = [];
        foreach ($names as $index => $name) {
            $base = (int) round((float) $data['percentage']);
            $obtained = max(0, min(100, $base + (($sequence + $index) % 7) - 3));
            $marks[] = [
                'subject_code' => strtoupper(substr(preg_replace('/[^A-Za-z]/', '', $name), 0, 8)),
                'subject_name' => $name,
                'subject_group' => in_array(strtolower($name), ['english', 'hindi', 'language'], true) ? 'LANGUAGES' : $group,
                'maximum_marks' => 100,
                'marks_obtained' => $obtained,
                'percentage' => $obtained,
            ];
        }

        return $marks;
    }
}
