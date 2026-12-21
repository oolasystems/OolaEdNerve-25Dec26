<?php

namespace App\BulkData\Definitions;

use App\BulkData\Contracts\BulkDataDefinition;
use App\Models\AdmissionApplicant;
use App\Models\AdmissionIntake;
use App\Models\Application;
use App\Models\Programme;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * Institution-scoped admission applicant/application importer.
 *
 * One spreadsheet row represents one application. Up to eight qualifying
 * examination subjects and one entrance examination can be captured per row.
 * Applicant credentials are never generated or activated by this import.
 */
class AdmissionApplicantBulkDefinition implements BulkDataDefinition
{
    private const SUBJECT_SLOTS = 8;

    public function key(): string { return 'admission_applicants'; }
    public function label(): string { return 'Admission Applicants and Merit Data'; }

    public function columns(): array
    {
        $columns = [
            'programme_code' => ['label' => 'Programme Code', 'required' => false, 'description' => 'Enter programme code or programme name. The importer selects the institution’s currently open intake automatically.'],
            'programme_name' => ['label' => 'Programme Name', 'required' => false, 'description' => 'Optional when programme_code is supplied; either code or name is required.'],
            'application_number' => ['label' => 'Application Number', 'required' => true],
            'first_name' => ['label' => 'First Name', 'required' => true],
            'middle_name' => ['label' => 'Middle Name', 'required' => false],
            'last_name' => ['label' => 'Last Name', 'required' => true],
            'father_name' => ['label' => 'Father Name', 'required' => false],
            'mother_name' => ['label' => 'Mother Name', 'required' => false],
            'date_of_birth' => ['label' => 'Date of Birth', 'required' => true, 'description' => 'YYYY-MM-DD'],
            'gender' => ['label' => 'Gender', 'required' => false],
            'category' => ['label' => 'Reservation Category', 'required' => false, 'description' => 'Institution category code/name; does not assign reservation quota.'],
            'nationality' => ['label' => 'Nationality', 'required' => false],
            'email' => ['label' => 'Applicant Email', 'required' => true],
            'mobile_country_code' => ['label' => 'Mobile Country Code', 'required' => false],
            'mobile' => ['label' => 'Mobile Number', 'required' => true],
            'address_line' => ['label' => 'Address', 'required' => false],
            'city' => ['label' => 'City', 'required' => false],
            'state' => ['label' => 'State', 'required' => false],
            'pin_code' => ['label' => 'PIN Code', 'required' => false],
            'application_status' => ['label' => 'Application Status', 'required' => false, 'description' => 'Defaults to new. Imported records should normally enter the review queue as new.'],
            'qualification_level' => ['label' => 'Qualification Level', 'required' => true, 'description' => 'e.g. UG / HSC / 12TH'],
            'qualification_name' => ['label' => 'Qualification Name', 'required' => true],
            'board_or_university' => ['label' => 'Board / University', 'required' => true],
            'qualification_institution' => ['label' => 'School / College Name', 'required' => false],
            'qualification_country' => ['label' => 'Qualification Country', 'required' => false],
            'qualification_state' => ['label' => 'Qualification State', 'required' => false],
            'qualification_roll_number' => ['label' => 'Qualification Roll Number', 'required' => false],
            'passing_year' => ['label' => 'Passing Year', 'required' => true, 'type' => 'number'],
            'qualification_result_status' => ['label' => 'Qualification Result Status', 'required' => false, 'description' => 'passed, appeared, awaiting_result'],
            'maximum_marks' => ['label' => 'Qualification Maximum Marks', 'required' => true, 'type' => 'number'],
            'marks_obtained' => ['label' => 'Qualification Marks Obtained', 'required' => true, 'type' => 'number'],
            'stream_or_subjects' => ['label' => 'Stream / Subjects', 'required' => false],
        ];

        for ($i = 1; $i <= self::SUBJECT_SLOTS; $i++) {
            $columns["subject_{$i}_code"] = ['label' => "Subject {$i} Code", 'required' => false];
            $columns["subject_{$i}_name"] = ['label' => "Subject {$i} Name", 'required' => false, 'description' => 'Name is required when marks are entered.'];
            $columns["subject_{$i}_group"] = ['label' => "Subject {$i} Group", 'required' => false, 'description' => 'e.g. PCM, PCB, LANGUAGE, COMMERCE.'];
            $columns["subject_{$i}_maximum_marks"] = ['label' => "Subject {$i} Maximum Marks", 'required' => false, 'type' => 'number'];
            $columns["subject_{$i}_marks_obtained"] = ['label' => "Subject {$i} Marks Obtained", 'required' => false, 'type' => 'number'];
            $columns["subject_{$i}_grade"] = ['label' => "Subject {$i} Grade", 'required' => false];
            $columns["subject_{$i}_is_core"] = ['label' => "Subject {$i} Is Core", 'required' => false, 'description' => 'yes or no; defaults to yes.'];
        }

        return [
            ...$columns,
            'entrance_exam_name' => ['label' => 'Entrance Exam Name', 'required' => false],
            'entrance_exam_year' => ['label' => 'Entrance Exam Year', 'required' => false],
            'entrance_registration_number' => ['label' => 'Entrance Registration Number', 'required' => false],
            'entrance_roll_number' => ['label' => 'Entrance Roll Number', 'required' => false],
            'entrance_paper_or_subject' => ['label' => 'Entrance Paper / Subject', 'required' => false],
            'entrance_score' => ['label' => 'Entrance Score', 'required' => false, 'type' => 'number'],
            'entrance_maximum_score' => ['label' => 'Entrance Maximum Score', 'required' => false, 'type' => 'number'],
            'entrance_score_percentage' => ['label' => 'Entrance Score Percentage', 'required' => false, 'type' => 'number'],
            'entrance_percentile' => ['label' => 'Entrance Percentile', 'required' => false, 'type' => 'number'],
            'entrance_rank' => ['label' => 'Entrance Rank', 'required' => false, 'type' => 'number'],
            'entrance_result_status' => ['label' => 'Entrance Result Status', 'required' => false, 'description' => 'valid, pending, not_appeared.'],
        ];
    }

    public function exampleRow(): array
    {
        $row = [
            'programme_code' => 'BTCSE',
            'programme_name' => 'B.Tech Computer Science and Engineering',
            'application_number' => 'JSPM-BTECHCSE-2026-0001',
            'first_name' => 'Aarav',
            'middle_name' => '',
            'last_name' => 'Patil',
            'father_name' => 'Rajesh Patil',
            'mother_name' => 'Sunita Patil',
            'date_of_birth' => '2005-04-15',
            'gender' => 'Male',
            'category' => 'OPEN',
            'nationality' => 'Indian',
            'email' => 'aarav.patil@example.test',
            'mobile_country_code' => '+91',
            'mobile' => '9876543210',
            'address_line' => 'Sample Road',
            'city' => 'Pune',
            'state' => 'Maharashtra',
            'pin_code' => '411001',
            'application_status' => 'new',
            'qualification_level' => 'UG',
            'qualification_name' => 'HSC (Class XII) - Science',
            'board_or_university' => 'Maharashtra State Board',
            'qualification_institution' => 'Sample Junior College',
            'qualification_country' => 'India',
            'qualification_state' => 'Maharashtra',
            'qualification_roll_number' => 'HSC260001',
            'passing_year' => 2025,
            'qualification_result_status' => 'passed',
            'maximum_marks' => 500,
            'marks_obtained' => 420,
            'stream_or_subjects' => 'Physics, Chemistry, Mathematics, English, Computer Science',
        ];
        $subjects = [
            ['PHY', 'Physics', 'PCM', 100, 88],
            ['CHE', 'Chemistry', 'PCM', 100, 82],
            ['MAT', 'Mathematics', 'PCM', 100, 91],
            ['ENG', 'English', 'LANGUAGE', 100, 79],
            ['CSC', 'Computer Science', 'OPTIONAL', 100, 80],
        ];
        for ($i = 1; $i <= self::SUBJECT_SLOTS; $i++) {
            $subject = $subjects[$i - 1] ?? ['', '', '', '', ''];
            $row["subject_{$i}_code"] = $subject[0];
            $row["subject_{$i}_name"] = $subject[1];
            $row["subject_{$i}_group"] = $subject[2];
            $row["subject_{$i}_maximum_marks"] = $subject[3];
            $row["subject_{$i}_marks_obtained"] = $subject[4];
            $row["subject_{$i}_grade"] = '';
            $row["subject_{$i}_is_core"] = $i <= 4 ? 'yes' : 'no';
        }
        return [
            ...$row,
            'entrance_exam_name' => 'MHT-CET',
            'entrance_exam_year' => '2026',
            'entrance_registration_number' => 'MHT26A0001',
            'entrance_roll_number' => 'MHT26A0001',
            'entrance_paper_or_subject' => 'PCM',
            'entrance_score' => 142,
            'entrance_maximum_score' => 200,
            'entrance_score_percentage' => 71,
            'entrance_percentile' => 94.25,
            'entrance_rank' => 12000,
            'entrance_result_status' => 'valid',
        ];
    }

    public function referenceData(User $user): array
    {
        return [
            'programme_reference' => 'Use programme code or programme name. The currently open intake is assigned automatically.',
            'application_statuses' => ['new', 'under_review'],
            'entrance_result_statuses' => ['valid', 'pending', 'not_appeared'],
        ];
    }

    public function validateRow(array $row, User $user): array
    {
        $errors = [];
        $v = fn (string $key): string => trim((string) ($row[$key] ?? ''));
        $institutionId = (int) $user->institution_id;

        foreach (['application_number', 'first_name', 'last_name', 'date_of_birth', 'email', 'mobile', 'qualification_level', 'qualification_name', 'board_or_university', 'passing_year', 'maximum_marks', 'marks_obtained'] as $field) {
            if ($v($field) === '') $errors[] = "{$field} is required.";
        }

        if ($v('application_number') !== '') {
            if (mb_strlen($v('application_number')) > 32) $errors[] = 'application_number must not exceed 32 characters.';
            if (Application::where('institution_id', $institutionId)->where('application_number', $v('application_number'))->exists()) $errors[] = 'application_number already exists in this institution.';
        }
        if ($v('email') !== '' && (!filter_var($v('email'), FILTER_VALIDATE_EMAIL) || mb_strlen($v('email')) > 150)) $errors[] = 'email must be a valid address of at most 150 characters.';
        $fullName = trim(implode(' ', array_filter([
            $v('first_name'),
            $v('middle_name'),
            $v('last_name'),
        ], static fn (string $part): bool => $part !== '')));
        if ($fullName !== '' && mb_strlen($fullName) > 180) {
            $errors[] = 'The combined applicant name must not exceed 180 characters.';
        }
        $existingApplicant = null;
        if ($v('email') !== '') {
            // An existing identity may be reused, but the portal allows only one
            // application per programme for an applicant regardless of intake.
            $existingApplicant = AdmissionApplicant::query()
                ->where('institution_id', $institutionId)
                ->where('normalized_email', mb_strtolower($v('email')))
                ->first();
        }
        if ($v('mobile') !== '' && mb_strlen($v('mobile')) > 30) $errors[] = 'mobile must not exceed 30 characters.';
        if ($v('date_of_birth') !== '') {
            $date = \DateTime::createFromFormat('!Y-m-d', $v('date_of_birth'));
            if (!$date || $date->format('Y-m-d') !== $v('date_of_birth')) $errors[] = 'date_of_birth must use YYYY-MM-DD.';
        }

        $programmeCode = $v('programme_code');
        $programmeName = $v('programme_name');
        if ($programmeCode === '' && $programmeName === '') {
            $errors[] = 'Either programme_code or programme_name is required.';
        } else {
            $programmeQuery = Programme::query()->where('institution_id', $institutionId);
            if ($programmeCode !== '') {
                $programmeQuery->where('code', $programmeCode);
            } else {
                $programmeQuery->whereRaw('LOWER(name) = ?', [mb_strtolower($programmeName)]);
            }
            $programme = $programmeQuery->first();
            if (!$programme) {
                $errors[] = 'Programme was not found in this institution.';
            } else {
                $intake = AdmissionIntake::query()
                    ->where('institution_id', $institutionId)
                    ->where('programme_id', $programme->id)
                    ->where('status', 'open')
                    ->whereDate('open_date', '<=', today())
                    ->whereDate('close_date', '>=', today())
                    ->orderByDesc('open_date')
                    ->orderByDesc('id')
                    ->first();
                if (!$intake) {
                    $errors[] = 'No currently open admission intake is configured for this programme in this institution.';
                } elseif ($existingApplicant && $existingApplicant->applications()
                    ->whereHas('intake', fn ($query) => $query->where('programme_id', $programme->id))
                    ->exists()) {
                    $errors[] = 'This applicant already has an application for this programme.';
                }
            }
        }
        if ($v('application_status') !== '' && !in_array($v('application_status'), ['new', 'under_review'], true)) {
            $errors[] = 'application_status must be new or under_review.';
        }

        $year = $v('passing_year');
        if ($year !== '' && (!ctype_digit($year) || (int) $year < 1950 || (int) $year > ((int) date('Y') + 1))) $errors[] = 'passing_year is outside the accepted range.';
        $max = $row['maximum_marks'] ?? null;
        $obtained = $row['marks_obtained'] ?? null;
        if (!is_numeric($max) || (float) $max <= 0) $errors[] = 'maximum_marks must be greater than zero.';
        if (!is_numeric($obtained) || (float) $obtained < 0 || (is_numeric($max) && (float) $obtained > (float) $max)) $errors[] = 'marks_obtained must be between zero and maximum_marks.';

        $subjectNames = [];
        for ($i = 1; $i <= self::SUBJECT_SLOTS; $i++) {
            $name = $v("subject_{$i}_name");
            $subjectMax = $row["subject_{$i}_maximum_marks"] ?? '';
            $subjectMarks = $row["subject_{$i}_marks_obtained"] ?? '';
            if ($name === '' && ($subjectMax !== '' || $subjectMarks !== '' || $v("subject_{$i}_code") !== '')) {
                $errors[] = "subject_{$i}_name is required when subject marks are supplied.";
                continue;
            }
            if ($name === '') continue;
            $key = mb_strtolower($name);
            if (isset($subjectNames[$key])) $errors[] = "Duplicate subject name '{$name}' in this application.";
            $subjectNames[$key] = true;
            if (!is_numeric($subjectMax) || (float) $subjectMax <= 0) $errors[] = "subject_{$i}_maximum_marks must be greater than zero.";
            if (!is_numeric($subjectMarks) || (float) $subjectMarks < 0 || (is_numeric($subjectMax) && (float) $subjectMarks > (float) $subjectMax)) $errors[] = "subject_{$i}_marks_obtained must be between zero and its maximum marks.";
            if ($v("subject_{$i}_is_core") !== '' && !in_array(strtolower($v("subject_{$i}_is_core")), ['yes', 'no', '1', '0', 'true', 'false'], true)) $errors[] = "subject_{$i}_is_core must be yes or no.";
        }

        $entranceStatus = strtolower($v('entrance_result_status'));
        if ($v('entrance_exam_name') !== '') {
            if ($entranceStatus === '') $errors[] = 'entrance_result_status is required when entrance_exam_name is supplied.';
            if ($entranceStatus === 'valid') {
                if (!is_numeric($row['entrance_score'] ?? null) || !is_numeric($row['entrance_maximum_score'] ?? null) || (float) $row['entrance_maximum_score'] <= 0 || (float) $row['entrance_score'] < 0 || (float) $row['entrance_score'] > (float) $row['entrance_maximum_score']) {
                    $errors[] = 'A valid entrance result requires score and maximum score, with score within range.';
                }
            } elseif (!in_array($entranceStatus, ['pending', 'not_appeared'], true)) {
                $errors[] = 'entrance_result_status must be valid, pending or not_appeared.';
            }
        } elseif ($entranceStatus !== '') {
            $errors[] = 'entrance_result_status requires entrance_exam_name.';
        }
        if ($v('entrance_score_percentage') !== '' && (!is_numeric($row['entrance_score_percentage']) || (float) $row['entrance_score_percentage'] < 0 || (float) $row['entrance_score_percentage'] > 100)) $errors[] = 'entrance_score_percentage must be between 0 and 100.';
        if ($v('entrance_percentile') !== '' && (!is_numeric($row['entrance_percentile']) || (float) $row['entrance_percentile'] < 0 || (float) $row['entrance_percentile'] > 100)) $errors[] = 'entrance_percentile must be between 0 and 100.';
        if ($v('entrance_rank') !== '' && (!ctype_digit($v('entrance_rank')) || (int) $v('entrance_rank') < 1)) $errors[] = 'entrance_rank must be a positive integer.';

        return array_values(array_unique($errors));
    }

    public function exportQuery(User $user): Builder
    {
        return Application::query()->with(['intake.programme', 'applicant'])->where('institution_id', $user->institution_id)->orderBy('id');
    }

    public function exportRow($record): array
    {
        $qualification = DB::table('admission_application_qualifications')
            ->where('institution_id', $record->institution_id)
            ->where('application_id', $record->id)
            ->orderBy('sort_order')->first();
        $subjects = $qualification ? DB::table('admission_application_qualification_subjects')
            ->where('institution_id', $record->institution_id)
            ->where('qualification_id', $qualification->id)
            ->orderBy('sort_order')->limit(self::SUBJECT_SLOTS)->get()->values() : collect();
        $entrance = DB::table('admission_application_entrance_exams')
            ->where('institution_id', $record->institution_id)
            ->where('application_id', $record->id)->orderBy('id')->first();

        $row = [
            'programme_code' => $record->intake?->programme?->code,
            'programme_name' => $record->intake?->programme?->name,
            'application_number' => $record->application_number,
            'first_name' => $record->first_name,
            'middle_name' => $record->middle_name,
            'last_name' => $record->last_name,
            'father_name' => $record->father_name,
            'mother_name' => $record->mother_name,
            'date_of_birth' => optional($record->dob)->format('Y-m-d'),
            'gender' => $record->gender,
            'category' => $record->category,
            'nationality' => $record->nationality,
            'email' => $record->email,
            'mobile_country_code' => $record->applicant?->mobile_country_code,
            'mobile' => $record->phone,
            'address_line' => $record->address_line,
            'city' => $record->city,
            'state' => $record->state,
            'pin_code' => $record->pin_code,
            'application_status' => $record->status,
            'qualification_level' => $qualification->qualification_level ?? '',
            'qualification_name' => $qualification->qualification_name ?? '',
            'board_or_university' => $qualification->board_or_university ?? '',
            'qualification_institution' => $qualification->institution_name ?? '',
            'qualification_country' => $qualification->country ?? '',
            'qualification_state' => $qualification->state ?? '',
            'qualification_roll_number' => $qualification->roll_number ?? '',
            'passing_year' => $qualification->passing_year ?? '',
            'qualification_result_status' => $qualification->result_status ?? '',
            'maximum_marks' => $qualification->maximum_marks ?? '',
            'marks_obtained' => $qualification->marks_obtained ?? '',
            'stream_or_subjects' => $qualification->stream_or_subjects ?? '',
        ];
        for ($i = 1; $i <= self::SUBJECT_SLOTS; $i++) {
            $subject = $subjects[$i - 1] ?? null;
            $row["subject_{$i}_code"] = $subject->subject_code ?? '';
            $row["subject_{$i}_name"] = $subject->subject_name ?? '';
            $row["subject_{$i}_group"] = $subject->subject_group ?? '';
            $row["subject_{$i}_maximum_marks"] = $subject->maximum_marks ?? '';
            $row["subject_{$i}_marks_obtained"] = $subject->marks_obtained ?? '';
            $row["subject_{$i}_grade"] = $subject->grade ?? '';
            $row["subject_{$i}_is_core"] = isset($subject->is_core) ? ($subject->is_core ? 'yes' : 'no') : '';
        }
        return [
            ...$row,
            'entrance_exam_name' => $entrance->exam_name ?? '',
            'entrance_exam_year' => $entrance->exam_year ?? '',
            'entrance_registration_number' => $entrance->registration_number ?? '',
            'entrance_roll_number' => $entrance->roll_number ?? '',
            'entrance_paper_or_subject' => $entrance->paper_or_subject ?? '',
            'entrance_score' => $entrance->score ?? '',
            'entrance_maximum_score' => $entrance->maximum_score ?? '',
            'entrance_score_percentage' => $entrance->score_percentage ?? '',
            'entrance_percentile' => $entrance->percentile ?? '',
            'entrance_rank' => $entrance->rank ?? '',
            'entrance_result_status' => $entrance->result_status ?? '',
        ];
    }

    public function importRow(array $row, User $user): ?Model
    {
        $institutionId = (int) $user->institution_id;
        $programmeQuery = Programme::query()->where('institution_id', $institutionId);
        $programmeCode = trim((string) ($row['programme_code'] ?? ''));
        $programmeName = trim((string) ($row['programme_name'] ?? ''));
        if ($programmeCode !== '') {
            $programmeQuery->where('code', $programmeCode);
        } else {
            $programmeQuery->whereRaw('LOWER(name) = ?', [mb_strtolower($programmeName)]);
        }
        $programme = $programmeQuery->firstOrFail();

        // Intake is an internal relationship, not an applicant spreadsheet field.
        // Resolve the institution-scoped intake that is open on the import date.
        $intake = AdmissionIntake::query()
            ->where('institution_id', $institutionId)
            ->where('programme_id', $programme->id)
            ->where('status', 'open')
            ->whereDate('open_date', '<=', today())
            ->whereDate('close_date', '>=', today())
            ->orderByDesc('open_date')
            ->orderByDesc('id')
            ->firstOrFail();


        $email = mb_strtolower(trim((string) $row['email']));
        $fullName = trim(implode(' ', array_filter([
            trim((string) ($row['first_name'] ?? '')),
            trim((string) ($row['middle_name'] ?? '')),
            trim((string) ($row['last_name'] ?? '')),
        ], static fn (string $part): bool => $part !== '')));

        // Every imported application gets an institution-scoped applicant identity.
        // This creates only a pending, unverified identity: no password, verification
        // token, ERP user, or login activation is generated by bulk import. The
        // applicant can subsequently use the normal registration/verification flow.
        $applicant = AdmissionApplicant::query()
            ->where('institution_id', $institutionId)
            ->where('normalized_email', $email)
            ->lockForUpdate()
            ->first();

        if (! $applicant) {
            $applicant = AdmissionApplicant::create([
                'institution_id' => $institutionId,
                'full_name' => $fullName,
                'email' => trim((string) $row['email']),
                'normalized_email' => $email,
                'mobile_country_code' => trim((string) ($row['mobile_country_code'] ?? '')) ?: null,
                'mobile' => trim((string) $row['mobile']),
                'status' => 'pending_verification',
            ]);
        } elseif ($applicant->applications()
            ->whereHas('intake', fn ($query) => $query->where('programme_id', $programme->id))
            ->exists()) {
            // Defensive guard for rows that were individually valid at preview
            // time but collide with an earlier row in the same import file.
            throw ValidationException::withMessages([
                'application_number' => 'This applicant already has an application for this programme.',
            ]);
        }

        $application = Application::create([
            'institution_id' => $institutionId,
            'applicant_id' => $applicant->id,
            'intake_id' => $intake->id,
            'first_name' => trim((string) $row['first_name']),
            'middle_name' => trim((string) ($row['middle_name'] ?? '')) ?: null,
            'last_name' => trim((string) $row['last_name']),
            'father_name' => trim((string) ($row['father_name'] ?? '')) ?: null,
            'mother_name' => trim((string) ($row['mother_name'] ?? '')) ?: null,
            'dob' => trim((string) $row['date_of_birth']),
            'gender' => trim((string) ($row['gender'] ?? '')) ?: null,
            'category' => trim((string) ($row['category'] ?? '')) ?: 'General',
            'nationality' => trim((string) ($row['nationality'] ?? '')) ?: 'Indian',
            'email' => trim((string) $row['email']),
            'phone' => trim((string) $row['mobile']),
            'address_line' => trim((string) ($row['address_line'] ?? '')) ?: null,
            'city' => trim((string) ($row['city'] ?? '')) ?: null,
            'state' => trim((string) ($row['state'] ?? '')) ?: null,
            'pin_code' => trim((string) ($row['pin_code'] ?? '')) ?: null,
            'last_exam_name' => trim((string) $row['qualification_name']),
            'last_exam_board_or_univ' => trim((string) $row['board_or_university']),
            'last_exam_year' => (int) $row['passing_year'],
            'last_exam_percentage' => round(((float) $row['marks_obtained'] / (float) $row['maximum_marks']) * 100, 2),
            'application_number' => trim((string) $row['application_number']),
            'status' => trim((string) ($row['application_status'] ?? '')) ?: 'new',
        ]);

        $qualification = DB::table('admission_application_qualifications')->insertGetId([
            'institution_id' => $institutionId,
            'application_id' => $application->id,
            'qualification_level' => trim((string) $row['qualification_level']),
            'qualification_name' => trim((string) $row['qualification_name']),
            'board_or_university' => trim((string) $row['board_or_university']),
            'institution_name' => trim((string) ($row['qualification_institution'] ?? '')) ?: null,
            'country' => trim((string) ($row['qualification_country'] ?? '')) ?: null,
            'state' => trim((string) ($row['qualification_state'] ?? '')) ?: null,
            'roll_number' => trim((string) ($row['qualification_roll_number'] ?? '')) ?: null,
            'passing_year' => (int) $row['passing_year'],
            'result_status' => trim((string) ($row['qualification_result_status'] ?? '')) ?: 'passed',
            'maximum_marks' => (float) $row['maximum_marks'],
            'marks_obtained' => (float) $row['marks_obtained'],
            'percentage' => round(((float) $row['marks_obtained'] / (float) $row['maximum_marks']) * 100, 2),
            'stream_or_subjects' => trim((string) ($row['stream_or_subjects'] ?? '')) ?: null,
            'sort_order' => 1,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        for ($i = 1; $i <= self::SUBJECT_SLOTS; $i++) {
            $name = trim((string) ($row["subject_{$i}_name"] ?? ''));
            if ($name === '') continue;
            $maximum = (float) $row["subject_{$i}_maximum_marks"];
            $obtained = (float) $row["subject_{$i}_marks_obtained"];
            DB::table('admission_application_qualification_subjects')->insert([
                'institution_id' => $institutionId,
                'qualification_id' => $qualification,
                'subject_code' => trim((string) ($row["subject_{$i}_code"] ?? '')) ?: null,
                'subject_name' => $name,
                'subject_group' => trim((string) ($row["subject_{$i}_group"] ?? '')) ?: null,
                'maximum_marks' => $maximum,
                'marks_obtained' => $obtained,
                'percentage' => round(($obtained / $maximum) * 100, 2),
                'grade' => trim((string) ($row["subject_{$i}_grade"] ?? '')) ?: null,
                'is_core' => in_array(strtolower(trim((string) ($row["subject_{$i}_is_core"] ?? 'yes'))), ['yes', '1', 'true'], true),
                'sort_order' => $i,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        if (trim((string) ($row['entrance_exam_name'] ?? '')) !== '') {
            DB::table('admission_application_entrance_exams')->insert([
                'institution_id' => $institutionId,
                'application_id' => $application->id,
                'exam_name' => trim((string) $row['entrance_exam_name']),
                'exam_year' => trim((string) ($row['entrance_exam_year'] ?? '')) ?: null,
                'registration_number' => trim((string) ($row['entrance_registration_number'] ?? '')) ?: null,
                'roll_number' => trim((string) ($row['entrance_roll_number'] ?? '')) ?: null,
                'paper_or_subject' => trim((string) ($row['entrance_paper_or_subject'] ?? '')) ?: null,
                'score' => ($row['entrance_score'] ?? '') === '' ? null : (float) $row['entrance_score'],
                'maximum_score' => ($row['entrance_maximum_score'] ?? '') === '' ? null : (float) $row['entrance_maximum_score'],
                'score_percentage' => ($row['entrance_score_percentage'] ?? '') === '' ? null : (float) $row['entrance_score_percentage'],
                'percentile' => ($row['entrance_percentile'] ?? '') === '' ? null : (float) $row['entrance_percentile'],
                'rank' => ($row['entrance_rank'] ?? '') === '' ? null : (int) $row['entrance_rank'],
                'result_status' => trim((string) ($row['entrance_result_status'] ?? '')) ?: null,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        return $application;
    }

    public function rowIdentity(array $row): ?string
    {
        return trim((string) ($row['application_number'] ?? '')) ?: null;
    }
}
