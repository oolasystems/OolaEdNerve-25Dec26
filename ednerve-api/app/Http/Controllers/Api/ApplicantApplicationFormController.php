<?php

namespace App\Http\Controllers\Api;

use App\Events\DomainNotificationRequested;
use App\Http\Controllers\Controller;
use App\Models\AdmissionApplicant;
use App\Models\Application;
use App\Services\ApplicantDocumentExtractionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class ApplicantApplicationFormController extends Controller
{
    public function show(Request $request, int $id): JsonResponse
    {
        $application = $this->owned($request->user(), $id);
        $version = $this->resolveVersion($application);
        $sections = [];
        $answers = [];
        if ($version) {
            $sections = DB::table('admission_form_sections')->where('institution_id', $application->institution_id)
                ->where('form_version_id', $version->id)->where('is_visible', true)->orderBy('sort_order')->get()
                ->map(function ($section) use ($application) {
                    $fields = DB::table('admission_form_fields')->where('institution_id', $application->institution_id)
                        ->where('section_id', $section->id)->where('is_visible', true)->orderBy('sort_order')->get()
                        ->map(function ($field) use ($application) {
                            // MySQL returns these flags as 0/1; expose real
                            // booleans so clients can rely on the contract
                            // (a strict `=== false` check failed for 0).
                            $field->is_required = (bool) $field->is_required;
                            $field->is_visible = (bool) $field->is_visible;
                            $field->is_applicant_editable = (bool) $field->is_applicant_editable;
                            $field->is_sensitive = (bool) ($field->is_sensitive ?? false);
                            $field->validation_rules = $field->validation_rules ? json_decode($field->validation_rules, true) : [];
                            $field->options = DB::table('admission_form_field_options')->where('institution_id', $application->institution_id)
                                ->where('field_id', $field->id)->where('is_active', true)->orderBy('sort_order')
                                ->get(['option_value as value', 'option_label as label'])->values();
                            return $field;
                        })->values();
                    return [
                        'id' => $section->id,
                        'key' => $section->section_key,
                        'title' => $section->title,
                        'description' => $section->description,
                        'required' => (bool) $section->is_required,
                        'fields' => $fields
                    ];
                })->values();
            $answers = DB::table('admission_application_answers')->where('institution_id', $application->institution_id)
                ->where('application_id', $application->id)->where('form_version_id', $version->id)
                ->pluck('answer_value', 'field_key')->map(fn($v) => $v === null ? null : json_decode($v, true));
        }
        $qualifications = DB::table('admission_application_qualifications')->where('institution_id', $application->institution_id)
            ->where('application_id', $application->id)->orderBy('sort_order')->orderBy('id')->get();
        foreach ($qualifications as $qualification) {
            $qualification->subjects = DB::table('admission_application_qualification_subjects')
                ->where('institution_id', $application->institution_id)
                ->where('qualification_id', $qualification->id)
                ->orderBy('sort_order')->orderBy('id')->get([
                    'id', 'subject_master_id as subject_id', 'subject_code', 'subject_name', 'subject_group', 'maximum_marks',
                    'marks_obtained', 'percentage', 'grade', 'is_core', 'sort_order',
                ]);
        }
        $entranceExams = DB::table('admission_application_entrance_exams')
            ->where('institution_id', $application->institution_id)
            ->where('application_id', $application->id)
            ->orderBy('id')
            ->get();
        $meritCriteria = DB::table('admission_merit_criteria')
            ->where('institution_id', $application->institution_id)
            ->where('intake_id', $application->intake_id)
            ->where('is_active', true)
            ->first();
        if ($meritCriteria) {
            $meritCriteria->qualifying_subject_rules = $meritCriteria->qualifying_subject_rules
                ? json_decode($meritCriteria->qualifying_subject_rules, true)
                : [];
        }
        $programmeId = DB::table('admission_intakes')
            ->where('institution_id', $application->institution_id)
            ->where('id', $application->intake_id)
            ->value('programme_id');
        $qualifyingRoutes = collect();
        if ($programmeId) {
            $qualifyingRoutes = DB::table('programme_qualifying_routes')
                ->where('institution_id', $application->institution_id)
                ->where('programme_id', $programmeId)
                ->where('is_active', true)
                ->orderBy('sort_order')->orderBy('id')->get();
            foreach ($qualifyingRoutes as $route) {
                $route->subjects = DB::table('programme_qualifying_route_subjects as rs')
                    ->join('subjects as s', function ($join) {
                        $join->on('s.id', '=', 'rs.subject_id')->on('s.institution_id', '=', 'rs.institution_id');
                    })
                    ->where('rs.institution_id', $application->institution_id)
                    ->where('rs.route_id', $route->id)
                    ->orderBy('rs.sort_order')
                    ->get(['s.id as subject_id', 's.code as subject_code', 's.name as subject_name',
                        'rs.requirement_type', 'rs.minimum_percentage']);
            }
        }
        $documents = DB::table('admission_application_documents')
            ->where('institution_id', $application->institution_id)
            ->where('application_id', $application->id)
            ->orderBy('document_type')
            ->orderByDesc('created_at')
            ->get(['id', 'document_type', 'original_filename', 'mime_type', 'file_size', 'verification_status', 'review_notes', 'reviewed_at', 'created_at']);
        return response()->json([
            'form_version' => $version ? ['id' => $version->id, 'version_number' => $version->version_number] : null,
            'sections' => $sections,
            'answers' => $answers,
            'qualifications' => $qualifications,
            'entrance_exams' => $entranceExams,
            'qualifying_routes' => $qualifyingRoutes,
            'merit_criteria' => $meritCriteria ? [
                'academic_weightage' => (float) $meritCriteria->academic_weightage,
                'entrance_weightage' => (float) $meritCriteria->entrance_weightage,
                'entrance_exam_name' => $meritCriteria->entrance_exam_name,
                'academic_qualification_level' => $meritCriteria->academic_qualification_level,
                'qualifying_subject_rules' => $meritCriteria->qualifying_subject_rules,
                'is_configured' => true,
            ] : ['is_configured' => false, 'academic_weightage' => null, 'entrance_weightage' => null, 'entrance_exam_name' => null, 'academic_qualification_level' => null, 'qualifying_subject_rules' => []],
            'documents' => $documents,
            'application' => ['id' => $application->id, 'status' => $application->status, 'application_number' => $application->application_number]
        ]);
    }

    public function saveAnswers(Request $request, int $id): JsonResponse
    {
        $application = $this->editable($request->user(), $id);
        $data = $request->validate(['answers' => ['required', 'array', 'max:200']]);
        $version = $this->resolveVersion($application);
        if (!$version) return response()->json(['message' => 'No published admission form is configured for this intake.'], 409);
        $fields = DB::table('admission_form_fields as f')->join('admission_form_sections as s', 's.id', '=', 'f.section_id')
            ->where('f.institution_id', $application->institution_id)->where('s.form_version_id', $version->id)
            ->where('f.is_visible', true)->where('f.is_applicant_editable', true)
            ->get(['f.field_key', 'f.field_type', 'f.validation_rules', 'f.is_required']);
        $allowed = $fields->keyBy('field_key');
        foreach ($data['answers'] as $key => $value) {
            if (!$allowed->has($key)) return response()->json(['message' => "Field {$key} is not editable in this form."], 422);
            $field = $allowed->get($key);
            if ($field->is_required && ($value === null || $value === '')) {
                return response()->json(['message' => "{$key} is required."], 422);
            }
            $rules = $field->validation_rules ? json_decode($field->validation_rules, true) : [];
            if (is_array($rules) && isset($rules['max']) && is_string($value) && mb_strlen($value) > (int)$rules['max']) {
                return response()->json(['message' => "{$key} exceeds the permitted length."], 422);
            }
            if (is_array($rules) && isset($rules['min']) && is_numeric($value) && $value < $rules['min']) {
                return response()->json(['message' => "{$key} is below the permitted minimum."], 422);
            }
            DB::table('admission_application_answers')->updateOrInsert(
                ['institution_id' => $application->institution_id, 'application_id' => $application->id, 'form_version_id' => $version->id, 'field_key' => $key],
                ['answer_value' => json_encode($value, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), 'updated_at' => now(), 'created_at' => now()]
            );
        }
        return response()->json(['message' => 'Application section saved successfully.']);
    }

    public function saveQualifications(Request $request, int $id): JsonResponse
    {
        $application = $this->editable($request->user(), $id);
        $data = $request->validate([
            'qualifications' => 'required|array|max:20',
            'qualifications.*.id' => 'sometimes|integer',
            'qualifications.*.qualification_level' => ['required', 'string', Rule::in(['secondary', 'higher_secondary', 'diploma', 'undergraduate', 'postgraduate', 'doctorate', 'other'])],
            'qualifications.*.qualifying_route_id' => 'nullable|integer',
            'qualifications.*.qualification_name' => 'required|string|max:180',
            'qualifications.*.board_or_university' => 'nullable|string|max:180',
            'qualifications.*.institution_name' => 'nullable|string|max:180',
            'qualifications.*.country' => 'nullable|string|max:80',
            'qualifications.*.state' => 'nullable|string|max:100',
            'qualifications.*.roll_number' => 'nullable|string|max:100',
            'qualifications.*.passing_year' => 'nullable|integer|between:1900,' . (today()->year + 1),
            'qualifications.*.result_status' => ['nullable', 'string', Rule::in(['passed', 'appearing', 'failed', 'awaiting_result'])],
            'qualifications.*.maximum_marks' => 'nullable|numeric|gt:0',
            'qualifications.*.marks_obtained' => 'nullable|numeric|min:0',
            'qualifications.*.cgpa' => 'nullable|numeric|min:0|max:10',
            'qualifications.*.percentage' => 'nullable|numeric|min:0|max:100',
            'qualifications.*.stream_or_subjects' => 'nullable|string|max:255',
            'qualifications.*.subjects' => 'sometimes|array|max:40',
            'qualifications.*.subjects.*.id' => 'sometimes|integer',
            'qualifications.*.subjects.*.subject_id' => 'nullable|integer',
            'qualifications.*.subjects.*.subject_code' => 'nullable|string|max:40',
            'qualifications.*.subjects.*.subject_name' => 'required|string|max:120',
            'qualifications.*.subjects.*.subject_group' => 'nullable|string|max:60',
            'qualifications.*.subjects.*.maximum_marks' => 'nullable|numeric|gt:0',
            'qualifications.*.subjects.*.marks_obtained' => 'nullable|numeric|min:0',
            'qualifications.*.subjects.*.grade' => 'nullable|string|max:20',
            'qualifications.*.subjects.*.is_core' => 'sometimes|boolean',
        ], [
            'qualifications.*.cgpa.max' => 'CGPA must be on a 10-point scale (0 to 10). If your result is 92%, enter 92 in Percentage and leave CGPA blank.',
            'qualifications.*.cgpa.min' => 'CGPA cannot be negative.',
            'qualifications.*.percentage.max' => 'Percentage cannot be greater than 100.',
            'qualifications.*.percentage.min' => 'Percentage cannot be negative.',
        ]);
        DB::transaction(function () use ($data, $application, $request) {
            $existing = DB::table('admission_application_qualifications')->where('institution_id', $application->institution_id)->where('application_id', $application->id)->pluck('id')->all();
            $kept = [];
            foreach ($data['qualifications'] as $index => $row) {
                $id = $row['id'] ?? null;
                unset($row['id']);
                if (!empty($row['qualifying_route_id'])) {
                    $programmeId = DB::table('admission_intakes')->where('institution_id', $application->institution_id)
                        ->where('id', $application->intake_id)->value('programme_id');
                    $routeExists = DB::table('programme_qualifying_routes')
                        ->where('institution_id', $application->institution_id)
                        ->where('programme_id', $programmeId)
                        ->where('id', $row['qualifying_route_id'])
                        ->where('is_active', true)->exists();
                    if (!$routeExists) {
                        throw ValidationException::withMessages([
                            "qualifications.{$index}.qualifying_route_id" => ['Select an active qualifying route for this programme.'],
                        ]);
                    }
                }
                $maximumMarks = isset($row['maximum_marks']) ? (float) $row['maximum_marks'] : null;
                $marksObtained = isset($row['marks_obtained']) ? (float) $row['marks_obtained'] : null;
                if ($maximumMarks !== null && $marksObtained !== null && $marksObtained > $maximumMarks) {
                    throw ValidationException::withMessages([
                        "qualifications.{$index}.marks_obtained" => ['Obtained marks cannot exceed maximum marks.'],
                    ]);
                }
                $calculatedPercentage = $maximumMarks !== null && $maximumMarks > 0 && $marksObtained !== null
                    ? round(($marksObtained / $maximumMarks) * 100, 2)
                    : null;
                $percentage = array_key_exists('percentage', $row) && $row['percentage'] !== null
                    ? round((float) $row['percentage'], 2)
                    : $calculatedPercentage;
                if ($calculatedPercentage !== null && $percentage !== null && abs($percentage - $calculatedPercentage) > 0.01) {
                    throw ValidationException::withMessages([
                        "qualifications.{$index}.percentage" => ['Percentage does not match obtained marks and maximum marks.'],
                    ]);
                }
                $payload = [
                    'institution_id' => $application->institution_id,
                    'application_id' => $application->id,
                    'qualification_level' => $row['qualification_level'],
                    'qualifying_route_id' => $row['qualifying_route_id'] ?? null,
                    'qualification_name' => $row['qualification_name'],
                    'board_or_university' => $row['board_or_university'] ?? null,
                    'institution_name' => $row['institution_name'] ?? null,
                    'country' => $row['country'] ?? null,
                    'state' => $row['state'] ?? null,
                    'roll_number' => $row['roll_number'] ?? null,
                    'passing_year' => $row['passing_year'] ?? null,
                    'result_status' => $row['result_status'] ?? 'passed',
                    'maximum_marks' => $maximumMarks,
                    'marks_obtained' => $marksObtained,
                    'cgpa' => $row['cgpa'] ?? null,
                    'percentage' => $percentage,
                    'stream_or_subjects' => $row['stream_or_subjects'] ?? null,
                    'sort_order' => $index,
                    'updated_at' => now()
                ];
                if ($id && in_array($id, $existing, true)) {
                    DB::table('admission_application_qualifications')->where('id', $id)->where('application_id', $application->id)->where('institution_id', $application->institution_id)->update($payload);
                    $qualificationId = $id;
                    $kept[] = $id;
                } else {
                    $payload['created_at'] = now();
                    $qualificationId = DB::table('admission_application_qualifications')->insertGetId($payload);
                    $kept[] = $qualificationId;
                }

                $subjects = $row['subjects'] ?? [];
                $subjectNames = array_map(fn ($subject) => mb_strtolower(trim($subject['subject_name'])), $subjects);
                if (count($subjectNames) !== count(array_unique($subjectNames))) {
                    throw ValidationException::withMessages([
                        "qualifications.{$index}.subjects" => ['Subject names must be unique within a qualification.'],
                    ]);
                }
                DB::table('admission_application_qualification_subjects')
                    ->where('institution_id', $application->institution_id)
                    ->where('qualification_id', $qualificationId)
                    ->delete();
                foreach ($subjects as $subjectIndex => $subject) {
                    $maximum = isset($subject['maximum_marks']) && $subject['maximum_marks'] !== '' ? (float) $subject['maximum_marks'] : null;
                    $obtained = isset($subject['marks_obtained']) && $subject['marks_obtained'] !== '' ? (float) $subject['marks_obtained'] : null;
                    if ($maximum !== null && $obtained !== null && $obtained > $maximum) {
                        throw ValidationException::withMessages([
                            "qualifications.{$index}.subjects.{$subjectIndex}.marks_obtained" => ['Obtained marks cannot exceed maximum marks.'],
                        ]);
                    }
                    if ($obtained !== null && $maximum === null) {
                        throw ValidationException::withMessages([
                            "qualifications.{$index}.subjects.{$subjectIndex}.maximum_marks" => ['Maximum marks are required when obtained marks are entered.'],
                        ]);
                    }
                    $subjectMasterId = isset($subject['subject_id']) ? (int) $subject['subject_id'] : null;
                    if ($subjectMasterId && !DB::table('subjects')->where('institution_id', $application->institution_id)->where('id', $subjectMasterId)->where('status', 'active')->exists()) {
                        throw ValidationException::withMessages([
                            "qualifications.{$index}.subjects.{$subjectIndex}.subject_id" => ['The selected subject is not an active subject in this institution.'],
                        ]);
                    }
                    DB::table('admission_application_qualification_subjects')->insert([
                        'institution_id' => $application->institution_id,
                        'qualification_id' => $qualificationId,
                        'subject_master_id' => $subjectMasterId,
                        'subject_code' => $subject['subject_code'] ?? null,
                        'subject_name' => trim($subject['subject_name']),
                        'subject_group' => $subject['subject_group'] ?? null,
                        'maximum_marks' => $maximum,
                        'marks_obtained' => $obtained,
                        'percentage' => $maximum !== null && $maximum > 0 && $obtained !== null ? round(($obtained / $maximum) * 100, 2) : null,
                        'grade' => $subject['grade'] ?? null,
                        'is_core' => $subject['is_core'] ?? true,
                        'sort_order' => $subjectIndex,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                }
            }
            DB::table('admission_application_qualifications')->where('institution_id', $application->institution_id)->where('application_id', $application->id)->whereNotIn('id', $kept ?: [0])->delete();

            DB::table('admission_application_events')->insert([
                'institution_id' => $application->institution_id,
                'application_id' => $application->id,
                'event_type' => 'qualification_details_saved',
                'remarks' => 'Applicant saved academic qualification and subject marks details.',
                'actor_type' => 'applicant',
                'actor_id' => $application->applicant_id,
                'metadata' => json_encode([
                    'qualification_count' => count($data['qualifications']),
                    'subject_count' => array_sum(array_map(fn ($qualification) => count($qualification['subjects'] ?? []), $data['qualifications'])),
                ], JSON_THROW_ON_ERROR),
                'occurred_at' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        });
        return response()->json(['message' => 'Academic qualifications saved successfully.']);
    }

    public function saveEntranceExams(Request $request, int $id): JsonResponse
    {
        $application = $this->editable($request->user(), $id);
        $data = $request->validate([
            'entrance_exams' => ['present', 'array', 'max:10'],
            'entrance_exams.*' => ['array'],
            'entrance_exams.*.id' => ['sometimes', 'integer'],
            'entrance_exams.*.exam_name' => ['nullable', 'string', 'max:150'],
            'entrance_exams.*.exam_year' => ['nullable', 'string', 'max:12'],
            'entrance_exams.*.registration_number' => ['nullable', 'string', 'max:100'],
            'entrance_exams.*.roll_number' => ['nullable', 'string', 'max:100'],
            'entrance_exams.*.paper_or_subject' => ['nullable', 'string', 'max:150'],
            'entrance_exams.*.score' => ['nullable', 'numeric', 'min:0'],
            'entrance_exams.*.maximum_score' => ['nullable', 'numeric', 'min:0'],
            'entrance_exams.*.score_percentage' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'entrance_exams.*.percentile' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'entrance_exams.*.rank' => ['nullable', 'integer', 'min:1'],
            'entrance_exams.*.result_status' => ['nullable', 'string', 'max:30'],
            'entrance_exams.*.scorecard_document_id' => ['nullable', 'integer'],
        ]);

        // Ignore blank rows created when an applicant accidentally clicks
        // 'Add entrance exam'. The institution's active merit configuration
        // (maintained by authorised staff) determines whether a result is required.
        $data['entrance_exams'] = array_values(array_filter(
            $data['entrance_exams'],
            fn (array $exam) => trim((string) ($exam['exam_name'] ?? '')) !== ''
        ));

        $criteria = DB::table('admission_merit_criteria')
            ->where('institution_id', $application->institution_id)
            ->where('intake_id', $application->intake_id)
            ->where('is_active', true)
            ->first();
        if ($criteria && (float) $criteria->entrance_weightage > 0 && count($data['entrance_exams']) === 0) {
            throw ValidationException::withMessages([
                'entrance_exams' => ['An entrance examination result is required by the configured merit criteria for this intake.'],
            ]);
        }

        DB::transaction(function () use ($application, $data) {
            $kept = [];
            foreach ($data['entrance_exams'] as $index => $exam) {
                $scorecardDocumentId = $exam['scorecard_document_id'] ?? null;
                if ($scorecardDocumentId && !DB::table('admission_application_documents')
                    ->where('institution_id', $application->institution_id)
                    ->where('application_id', $application->id)
                    ->where('id', $scorecardDocumentId)
                    ->where('document_type', 'entrance_scorecard')
                    ->exists()) {
                    throw ValidationException::withMessages([
                        "entrance_exams.{$index}.scorecard_document_id" => ['The scorecard must belong to this application.'],
                    ]);
                }

                $maximumScore = isset($exam['maximum_score']) ? (float) $exam['maximum_score'] : null;
                $score = isset($exam['score']) ? (float) $exam['score'] : null;
                if ($maximumScore !== null && $score !== null && $score > $maximumScore) {
                    throw ValidationException::withMessages([
                        "entrance_exams.{$index}.score" => ['Obtained score cannot exceed maximum score.'],
                    ]);
                }

                $payload = [
                    'institution_id' => $application->institution_id,
                    'application_id' => $application->id,
                    'exam_name' => trim($exam['exam_name']),
                    'exam_year' => $exam['exam_year'] ?? null,
                    'registration_number' => $exam['registration_number'] ?? null,
                    'roll_number' => $exam['roll_number'] ?? null,
                    'paper_or_subject' => $exam['paper_or_subject'] ?? null,
                    'score' => $score,
                    'maximum_score' => $maximumScore,
                    'score_percentage' => $exam['score_percentage'] ?? (
                        $maximumScore && $maximumScore > 0 && $score !== null
                            ? round(($score / $maximumScore) * 100, 3)
                            : null
                    ),
                    'percentile' => $exam['percentile'] ?? null,
                    'rank' => $exam['rank'] ?? null,
                    'result_status' => $exam['result_status'] ?? null,
                    'scorecard_document_id' => $scorecardDocumentId,
                    'updated_at' => now(),
                ];

                $existingId = $exam['id'] ?? null;
                $existing = $existingId
                    ? DB::table('admission_application_entrance_exams')
                        ->where('institution_id', $application->institution_id)
                        ->where('application_id', $application->id)
                        ->where('id', $existingId)
                        ->exists()
                    : false;

                if ($existing) {
                    DB::table('admission_application_entrance_exams')
                        ->where('institution_id', $application->institution_id)
                        ->where('application_id', $application->id)
                        ->where('id', $existingId)
                        ->update($payload);
                    $kept[] = $existingId;
                } else {
                    $payload['created_at'] = now();
                    $kept[] = DB::table('admission_application_entrance_exams')->insertGetId($payload);
                }
            }

            DB::table('admission_application_entrance_exams')
                ->where('institution_id', $application->institution_id)
                ->where('application_id', $application->id)
                ->whereNotIn('id', $kept ?: [0])
                ->delete();
        });

        return response()->json(['message' => 'Entrance examination details saved successfully.']);
    }

    public function uploadDocument(Request $request, int $id): JsonResponse
    {
        $applicant = $request->user();
        $application = $this->owned($applicant, $id);
        $data = $request->validate([
            'document_type' => ['required', 'string', 'max:120'],
            'file' => ['required', 'file', 'mimes:pdf,jpg,jpeg,png,webp,gif,bmp,tif,tiff,heic,heif,avif', 'max:10240'],
        ]);

        $version = $this->resolveVersion($application);
        if (!$version) {
            return response()->json(['message' => 'No published admission form is configured for this intake.'], 409);
        }

        $field = DB::table('admission_form_fields as f')
            ->join('admission_form_sections as s', 's.id', '=', 'f.section_id')
            ->where('f.institution_id', $application->institution_id)
            ->where('s.form_version_id', $version->id)
            ->where('s.is_visible', true)
            ->where('f.is_visible', true)
            ->where('f.is_applicant_editable', true)
            ->where('f.field_key', $data['document_type'])
            ->where('f.field_type', 'file')
            ->first();

        if (!$field) {
            throw ValidationException::withMessages([
                'document_type' => ['This document is not configured as an applicant-uploadable field.'],
            ]);
        }

        $file = $data['file'];
        $directory = "admissions/{$application->institution_id}/applications/{$application->id}";
        $filename = Str::uuid()->toString() . '.' . $file->guessExtension();
        $storageKey = $file->storeAs($directory, $filename, 'private');

        if (!$storageKey || !Storage::disk('private')->exists($storageKey)) {
            return response()->json(['message' => 'The document could not be stored. Please try again.'], 500);
        }

        try {
            $document = DB::transaction(function () use ($application, $data, $file, $storageKey) {
                $locked = Application::query()
                    ->where('institution_id', $application->institution_id)
                    ->whereKey($application->id)
                    ->lockForUpdate()
                    ->firstOrFail();

                $oldDocuments = DB::table('admission_application_documents')
                    ->where('institution_id', $locked->institution_id)
                    ->where('application_id', $locked->id)
                    ->where('document_type', $data['document_type'])
                    ->orderByDesc('id')
                    ->get(['id', 'storage_disk', 'storage_key', 'verification_status']);

                if ($locked->status !== 'draft') {
                    abort_unless(
                        $oldDocuments->contains(fn($document) => $document->verification_status === 'returned'),
                        409,
                        'After submission, only a document returned by the institution can be replaced.'
                    );
                }

                $documentId = DB::table('admission_application_documents')->insertGetId([
                    'institution_id' => $locked->institution_id,
                    'application_id' => $locked->id,
                    'document_type' => $data['document_type'],
                    'original_filename' => mb_substr($file->getClientOriginalName(), 0, 255),
                    'storage_disk' => 'private',
                    'storage_key' => $storageKey,
                    'mime_type' => $file->getMimeType(),
                    'file_size' => $file->getSize(),
                    'checksum_sha256' => hash_file('sha256', $file->getRealPath()),
                    'verification_status' => 'pending',
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);

                // admission_application_entrance_exams.scorecard_document_id
                // references documents with restrictOnDelete. Re-point saved
                // entrance exams at the replacement before old rows are deleted
                // or superseded; otherwise re-uploading a scorecard fails with a
                // foreign-key error.
                $oldDocumentIds = $oldDocuments->pluck('id')->all();
                if ($oldDocumentIds) {
                    DB::table('admission_application_entrance_exams')
                        ->where('institution_id', $locked->institution_id)
                        ->whereIn('scorecard_document_id', $oldDocumentIds)
                        ->update(['scorecard_document_id' => $documentId, 'updated_at' => now()]);
                }

                if ($locked->status === 'draft') {
                    DB::table('admission_application_documents')
                        ->whereIn('id', $oldDocumentIds)
                        ->delete();
                } else {
                    DB::table('admission_application_documents')
                        ->where('institution_id', $locked->institution_id)
                        ->where('application_id', $locked->id)
                        ->where('document_type', $data['document_type'])
                        ->where('verification_status', 'returned')
                        ->update(['verification_status' => 'superseded', 'updated_at' => now()]);

                    DB::table('admission_application_events')->insert([
                        'institution_id' => $locked->institution_id,
                        'application_id' => $locked->id,
                        'event_type' => 'document_reuploaded',
                        'from_status' => 'returned',
                        'to_status' => 'pending',
                        'remarks' => 'Applicant uploaded a replacement document.',
                        'actor_type' => 'applicant',
                        'actor_id' => $locked->applicant_id,
                        'metadata' => json_encode(['document_id' => $documentId, 'document_type' => $data['document_type']], JSON_THROW_ON_ERROR),
                        'occurred_at' => now(),
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                }

                return [
                    'document' => DB::table('admission_application_documents')->where('id', $documentId)
                        ->first(['id', 'document_type', 'original_filename', 'mime_type', 'file_size', 'verification_status', 'created_at']),
                    'old_documents' => $locked->status === 'draft' ? $oldDocuments : collect(),
                ];
            });
        } catch (\Throwable $exception) {
            Storage::disk('private')->delete($storageKey);
            throw $exception;
        }

        if (empty($document['document'])) {
            Storage::disk('private')->delete($storageKey);
            return response()->json([
                'message' => 'The document file was stored, but its application record could not be confirmed. Please retry.',
            ], 500);
        }

        foreach ($document['old_documents'] as $oldDocument) {
            try {
                Storage::disk($oldDocument->storage_disk)->delete($oldDocument->storage_key);
            } catch (\Throwable $exception) {
                // The replacement record is already committed; an unreadable old
                // file must not turn a successful upload into an error response.
                report($exception);
            }
        }

        return response()->json([
            'message' => 'Document uploaded successfully.',
            'document' => $document['document'],
        ], 201);
    }

    public function extractDocument(Request $request, int $id, int $documentId, ApplicantDocumentExtractionService $extractor): JsonResponse
    {
        $application = $this->editable($request->user(), $id);
        $document = DB::table('admission_application_documents')
            ->where('institution_id', $application->institution_id)
            ->where('application_id', $application->id)
            ->where('id', $documentId)
            ->first();

        abort_unless($document, 404, 'Uploaded document not found.');

        try {
            $extraction = $extractor->extract(
                $document->storage_disk,
                $document->storage_key,
                $document->mime_type,
                $document->document_type
            );
        } catch (\Throwable $exception) {
            report($exception);
            return response()->json([
                'message' => $exception instanceof \RuntimeException
                    ? $exception->getMessage()
                    : 'Unable to extract this document. Please enter the details manually.',
            ], 422);
        }

        return response()->json([
            'message' => 'Document extraction completed. Review all suggested values before saving.',
            'extraction' => $extraction,
        ]);
    }

    public function submit(Request $request, int $id): JsonResponse
    {
        $data = $request->validate([
            'declaration_accepted' => ['required', 'accepted'],
        ]);

        $applicant = $request->user();

        $result = DB::transaction(function () use ($applicant, $id, $data) {
            $application = Application::query()
                ->where('institution_id', $applicant->institution_id)
                ->where('applicant_id', $applicant->id)
                ->whereKey($id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($application->status !== 'draft') {
                throw ValidationException::withMessages([
                    'application' => ['This application has already been submitted or is no longer editable.'],
                ]);
            }

            $feePolicyRow = DB::table('admission_intake_policies')
                ->where('institution_id', $application->institution_id)
                ->where('intake_id', $application->intake_id)
                ->first();
            $feePolicy = $feePolicyRow ? (json_decode($feePolicyRow->fee_policy ?: '{}', true) ?: []) : [];
            $feeRequired = (bool) ($feePolicy['application_fee_required'] ?? true);
            $applicationFee = array_key_exists('application_fee', $feePolicy)
                ? (float) $feePolicy['application_fee']
                : (float) ($application->intake()->value('application_fee') ?? 0);
            if ($feeRequired && $applicationFee > 0) {
                $feePaid = DB::table('admission_payment_orders')
                    ->where('institution_id', $application->institution_id)
                    ->where('application_id', $application->id)
                    ->where('purpose', 'application_fee')
                    ->where('status', 'paid')
                    ->where('amount', '>=', $applicationFee)
                    ->exists();
                if (!$feePaid) {
                    throw ValidationException::withMessages([
                        'application_fee' => ['Please complete and verify the application fee payment before submitting this application.'],
                    ]);
                }
            }

            $version = $this->resolveVersion($application);
            if (!$version) {
                return ['conflict' => 'No published admission form is configured for this intake.'];
            }

            $requiredErrors = [];
            $requiredBaseFields = [
                'first_name' => 'First name',
                'last_name' => 'Last name',
                'dob' => 'Date of birth',
                'phone' => 'Mobile number',
                'address_line' => 'Correspondence address',
                'city' => 'City',
                'state' => 'State',
                'pin_code' => 'PIN / postal code',
            ];

            foreach ($requiredBaseFields as $column => $label) {
                if (blank($application->{$column})) {
                    $requiredErrors["application.{$column}"] = ["{$label} is required before submission."];
                }
            }

            $sections = DB::table('admission_form_sections')
                ->where('institution_id', $application->institution_id)
                ->where('form_version_id', $version->id)
                ->where('is_visible', true)
                ->get();

            $fields = DB::table('admission_form_fields as f')
                ->join('admission_form_sections as s', 's.id', '=', 'f.section_id')
                ->where('f.institution_id', $application->institution_id)
                ->where('s.form_version_id', $version->id)
                ->where('s.is_visible', true)
                ->where('f.is_visible', true)
                ->where('f.is_required', true)
                ->get(['f.id as field_id', 'f.field_key', 'f.label', 'f.field_type', 'f.is_applicant_editable']);

            $answers = DB::table('admission_application_answers')
                ->where('institution_id', $application->institution_id)
                ->where('application_id', $application->id)
                ->where('form_version_id', $version->id)
                ->pluck('answer_value', 'field_key')
                ->map(fn($value) => $value === null ? null : json_decode($value, true));

            foreach ($fields as $field) {
                // These fields are derived from the selected intake or applicant account
                // and are intentionally not editable through the dynamic answer API.
                if (!$field->is_applicant_editable) {
                    continue;
                }

                if ($field->field_type === 'file') {
                    // Match the record to this application and institution, and
                    // verify the file still exists on its disk. A database row
                    // alone does not prove the applicant has a usable document.
                    $document = DB::table('admission_application_documents')
                        ->where('institution_id', $application->institution_id)
                        ->where('application_id', $application->id)
                        ->where('document_type', $field->field_key)
                        ->orderByDesc('id')
                        ->first(['storage_disk', 'storage_key']);
                    if (!$document) {
                        $requiredErrors["documents.{$field->field_key}"] = ["{$field->label} must be uploaded."];
                        continue;
                    }
                    try {
                        $stored = Storage::disk($document->storage_disk)->exists($document->storage_key);
                    } catch (\Throwable $exception) {
                        report($exception);
                        $stored = false;
                    }
                    if (!$stored) {
                        $requiredErrors["documents.{$field->field_key}"] = ["The stored file for {$field->label} is missing. Please upload it again."];
                    }
                    continue;
                }

                $value = $answers->get($field->field_key);
                if ($field->field_type === 'boolean') {
                    if (!in_array($value, [true, 1, '1', 'true'], true)) {
                        $requiredErrors["answers.{$field->field_key}"] = ["{$field->label} must be accepted."];
                    }
                    continue;
                }

                if (blank($value)) {
                    $requiredErrors["answers.{$field->field_key}"] = ["{$field->label} is required."];
                    continue;
                }

                if (in_array($field->field_type, ['select', 'dropdown', 'radio'], true)) {
                    $optionExists = DB::table('admission_form_field_options')
                        ->where('institution_id', $application->institution_id)
                        ->where('field_id', $field->field_id)
                        ->where('option_value', (string) $value)
                        ->where('is_active', true)
                        ->exists();
                    // Qualification result values are authoritative in
                    // saveQualifications(). Accept them even when an older form
                    // version has not had the matching option row added yet.
                    $qualificationResult = $field->field_key === 'result_status'
                        && in_array((string) $value, ['passed', 'appearing', 'awaiting_result', 'failed', 'awaited'], true);
                    if (!$optionExists && !$qualificationResult) {
                        $requiredErrors["answers.{$field->field_key}"] = ["Select a valid {$field->label} option."];
                    }
                }
            }

            $academicSectionRequired = $sections->contains(
                fn($section) => $section->section_key === 'academic' && (bool) $section->is_required
            );

            if ($academicSectionRequired) {
                $qualificationCount = DB::table('admission_application_qualifications')
                    ->where('institution_id', $application->institution_id)
                    ->where('application_id', $application->id)
                    ->count();

                if ($qualificationCount === 0) {
                    $requiredErrors['qualifications'] = ['Add at least one academic qualification before submission.'];
                }
            }

            $meritCriteria = DB::table('admission_merit_criteria')
                ->where('institution_id', $application->institution_id)
                ->where('intake_id', $application->intake_id)
                ->where('is_active', true)
                ->first();
            if ($meritCriteria && (float) $meritCriteria->entrance_weightage > 0) {
                $hasEntranceResult = DB::table('admission_application_entrance_exams')
                    ->where('institution_id', $application->institution_id)
                    ->where('application_id', $application->id)
                    ->exists();
                if (!$hasEntranceResult) {
                    $requiredErrors['entrance_exams'] = ['An entrance examination result is required by the configured merit criteria for this intake.'];
                }
            }

            if ($requiredErrors) {
                throw ValidationException::withMessages($requiredErrors);
            }

            $submittedAt = now();

            $application->status = 'under_review';
            $application->save();

            DB::table('admission_application_events')->insert([
                'institution_id' => $application->institution_id,
                'application_id' => $application->id,
                'event_type' => 'applicant_submitted',
                'from_status' => 'draft',
                'to_status' => 'under_review',
                'remarks' => 'Application submitted by applicant.',
                'actor_type' => 'applicant',
                'actor_id' => $applicant->id,
                'metadata' => json_encode([
                    'declaration_accepted' => (bool) $data['declaration_accepted'],
                    'declaration_version' => 'admission-application-v1',
                    'declaration_accepted_at' => $submittedAt->toISOString(),
                ], JSON_UNESCAPED_SLASHES),
                'occurred_at' => $submittedAt,
                'created_at' => $submittedAt,
                'updated_at' => $submittedAt,
            ]);

            return [
                'application' => $application->fresh(['intake.programme', 'intake.academicSession']),
                'submitted_at' => $submittedAt->toISOString(),
            ];
        });

        if (isset($result['conflict'])) {
            return response()->json(['message' => $result['conflict']], 409);
        }

        $app = $result['application'];
        $programmeName = $app->intake?->programme?->name ?? 'selected programme';

        DomainNotificationRequested::dispatch(
            templateKey: 'admissions.application_submitted',
            institutionId: (int) $app->institution_id,
            email: $applicant->email,
            recipientName: $applicant->full_name ?: $app->full_name,
            variables: [
                'application_number' => $app->application_number,
                'programme_name' => $programmeName,
            ],
            options: [
                'dedupe_key' => "app_submitted_{$app->id}",
            ],
        );

        DomainNotificationRequested::dispatch(
            templateKey: 'admissions.application_submitted',
            institutionId: (int) $app->institution_id,
            permissionCode: 'admissions.applications.review',
            variables: [
                'application_number' => $app->application_number,
                'programme_name' => $programmeName,
            ],
            options: [
                'action_url' => '/institution/admissions/applications',
                'action_label' => 'Review applications',
                'dedupe_key' => "app_submitted_staff_{$app->id}",
            ],
        );

        return response()->json([
            'message' => 'Your application has been submitted successfully and is now under review.',
            'application' => [
                'id' => $result['application']->id,
                'application_number' => $result['application']->application_number,
                'status' => $result['application']->status,
                'submitted_at' => $result['submitted_at'],
            ],
        ]);
    }

    private function resolveVersion(Application $application): ?object
    {
        if ($application->form_version_id) return DB::table('admission_form_versions')->where('institution_id', $application->institution_id)->where('id', $application->form_version_id)->where('status', 'published')->first();
        $intake = DB::table('admission_intakes')->where('institution_id', $application->institution_id)->where('id', $application->intake_id)->first();
        if (!$intake) return null;
        $programme = DB::table('programmes')->where('institution_id', $application->institution_id)->where('id', $intake->programme_id)->first();
        $programmeText = strtolower(($programme->code ?? '') . ' ' . ($programme->name ?? ''));
        $admissionLevel = (str_contains($programmeText, 'phd') || str_contains($programmeText, 'doctoral') || str_contains($programmeText, 'doctor of philosophy')) ? 'PHD' : (($programme->level ?? 'UG') === 'PG' ? 'PG' : 'UG');
        $version = DB::table('admission_form_versions as v')->join('admission_form_templates as t', 't.id', '=', 'v.template_id')
            ->where('v.institution_id', $application->institution_id)->where('v.status', 'published')
            ->where(function ($q) use ($intake, $admissionLevel) {
                $q->where('t.intake_id', $intake->id)
                    ->orWhere(function ($q) use ($intake, $admissionLevel) {
                        $q->whereNull('t.intake_id')->where(function ($q) use ($intake, $admissionLevel) {
                            $q->where('t.programme_id', $intake->programme_id)
                                ->orWhere(function ($q) use ($admissionLevel) {
                                    $q->whereNull('t.programme_id')->where('t.admission_level', $admissionLevel);
                                });
                        });
                    });
            })
            ->orderByRaw('CASE WHEN t.intake_id IS NOT NULL THEN 0 WHEN t.programme_id IS NOT NULL THEN 1 ELSE 2 END')
            ->orderByDesc('v.version_number')->select('v.*')->first();
        if ($version) $application->forceFill(['form_version_id' => $version->id])->save();
        return $version;
    }

    private function owned(AdmissionApplicant $applicant, int $id): Application
    {
        return Application::query()->where('institution_id', $applicant->institution_id)->where('applicant_id', $applicant->id)->whereKey($id)->firstOrFail();
    }
    
    private function editable(AdmissionApplicant $applicant, int $id): Application
    {
        $application = $this->owned($applicant, $id);
        abort_unless($application->status === 'draft', 409, 'Only draft applications can be edited.');
        return $application;
    }
}
