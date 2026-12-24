<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ExternalPersonProfile;
use App\Models\ExternalPersonFormTemplate;
use App\Models\ExternalPersonFormSubmission;
use App\Models\ExternalExaminerAssignment;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class ExternalExaminerWorkflowController extends Controller
{
    private function institution(Request $request): int { return (int) $request->user()->institution_id; }

    private function audit(Request $request, string $event, ?int $assignmentId = null, ?int $submissionId = null, array $details = []): void
    {
        DB::table('external_examiner_audit_events')->insert([
            'institution_id' => $this->institution($request), 'assignment_id' => $assignmentId,
            'submission_id' => $submissionId, 'actor_user_id' => $request->user()->id,
            'event' => $event, 'details' => json_encode($details), 'created_at' => now(),
        ]);
    }

    private function view(Request $request): void
    {
        abort_unless($request->user()->isInstitutionAdmin()
            || $request->user()->hasRole('examination_officer')
            || $request->user()->hasPermission('external_examiners.view')
            || $request->user()->hasPermission('external_examiners.manage')
            || $request->user()->hasPermission('examinations.manage'), 403);
    }

    private function manage(Request $request): void
    {
        abort_unless($request->user()->isInstitutionAdmin()
            || $request->user()->hasRole('examination_officer')
            || $request->user()->hasPermission('external_examiners.manage')
            || $request->user()->hasPermission('examinations.manage'), 403);
    }

    private function profile(Request $request): ExternalPersonProfile
    {
        $user = $request->user();
        abort_unless($user->hasRole('external_examiner'), 403);
        return ExternalPersonProfile::where('institution_id', $this->institution($request))
            ->where('user_id', $user->id)->where('is_active', true)->firstOrFail();
    }

    private function ownAssignment(Request $request, int $id): ExternalExaminerAssignment
    {
        $person = $this->profile($request);
        return ExternalExaminerAssignment::where('institution_id', $this->institution($request))
            ->whereHas('examiner', fn ($q) => $q->where('external_person_id', $person->id))
            ->with('examiner')->findOrFail($id);
    }

    private function standardTemplates(): array
    {
        return [
            ['code'=>'attendance-absentee','name'=>'Attendance & Absentee Report','category'=>'attendance_absentee','fields'=>[
                ['name'=>'examination_date','label'=>'Examination date','type'=>'date','required'=>true],
                ['name'=>'programme','label'=>'Programme / course','type'=>'text','required'=>true],
                ['name'=>'subject_paper','label'=>'Subject / paper and code','type'=>'text','required'=>true],
                ['name'=>'semester_year','label'=>'Semester / year','type'=>'text','required'=>true],
                ['name'=>'session','label'=>'Session / batch','type'=>'text','required'=>false],
                ['name'=>'registered_count','label'=>'Candidates registered','type'=>'number','required'=>true],
                ['name'=>'present_count','label'=>'Candidates present','type'=>'number','required'=>true],
                ['name'=>'absent_count','label'=>'Candidates absent','type'=>'number','required'=>true],
                ['name'=>'absent_roll_numbers','label'=>'Absent candidates (roll numbers and names)','type'=>'textarea','required'=>false],
                ['name'=>'remarks','label'=>'Remarks','type'=>'textarea','required'=>false],
            ]],
            ['code'=>'marks-statement','name'=>'Final Marks Statement','category'=>'marks_statement','fields'=>[
                ['name'=>'examination_date','label'=>'Examination date','type'=>'date','required'=>true],
                ['name'=>'programme','label'=>'Programme / course','type'=>'text','required'=>true],
                ['name'=>'subject_paper','label'=>'Subject / paper and code','type'=>'text','required'=>true],
                ['name'=>'semester_year','label'=>'Semester / year','type'=>'text','required'=>true],
                ['name'=>'assessment_components','label'=>'Assessment components and maximum marks','type'=>'textarea','required'=>true],
                ['name'=>'student_marks','label'=>'Student-wise roll number, name and marks (one student per line)','type'=>'textarea','required'=>true],
                ['name'=>'total_candidates','label'=>'Total candidates assessed','type'=>'number','required'=>true],
                ['name'=>'remarks','label'=>'Remarks / withheld cases','type'=>'textarea','required'=>false],
            ]],
            ['code'=>'remuneration-tada','name'=>'Remuneration & TA/DA Claim','category'=>'remuneration_tada','fields'=>[
                ['name'=>'examiner_name','label'=>'Examiner name','type'=>'text','required'=>true],
                ['name'=>'institution_name','label'=>'Host institution','type'=>'text','required'=>true],
                ['name'=>'examination_dates','label'=>'Dates of examination duty','type'=>'text','required'=>true],
                ['name'=>'assessment_type','label'=>'Assessment / duty type','type'=>'select','options'=>['Practical','Oral / Viva','Project','Dissertation','Theory assessment','Other'],'required'=>true],
                ['name'=>'candidate_count','label'=>'Candidates assessed','type'=>'number','required'=>true],
                ['name'=>'duty_days','label'=>'Number of duty days','type'=>'number','required'=>true],
                ['name'=>'honorarium_rate','label'=>'Honorarium rate (INR)','type'=>'number','required'=>true],
                ['name'=>'honorarium_amount','label'=>'Honorarium amount (INR)','type'=>'number','required'=>true],
                ['name'=>'travel_from','label'=>'Travel originating from','type'=>'text','required'=>false],
                ['name'=>'travel_mode','label'=>'Mode of travel','type'=>'select','options'=>['Rail','Bus','Air','Personal vehicle','Other'],'required'=>false],
                ['name'=>'travel_amount','label'=>'Travel fare (INR)','type'=>'number','required'=>false],
                ['name'=>'da_days','label'=>'DA eligible days','type'=>'number','required'=>false],
                ['name'=>'da_rate','label'=>'DA rate per day (INR)','type'=>'number','required'=>false],
                ['name'=>'other_expenses','label'=>'Other admissible expenses (INR)','type'=>'number','required'=>false],
                ['name'=>'bank_reference','label'=>'Bank / payment reference (if institution requires)','type'=>'text','required'=>false],
                ['name'=>'claim_declaration','label'=>'Declaration','type'=>'checkbox','required'=>true],
            ]],
            ['code'=>'duty-certificate','name'=>'Examination Duty / Attendance Certificate','category'=>'duty_certificate','fields'=>[
                ['name'=>'examiner_name','label'=>'Examiner name','type'=>'text','required'=>true],
                ['name'=>'designation','label'=>'Designation and department','type'=>'text','required'=>true],
                ['name'=>'home_institution','label'=>'Parent institution / organisation','type'=>'text','required'=>true],
                ['name'=>'host_institution','label'=>'Host institution','type'=>'text','required'=>true],
                ['name'=>'duty_description','label'=>'Examination duty performed','type'=>'textarea','required'=>true],
                ['name'=>'from_date','label'=>'Duty from date','type'=>'date','required'=>true],
                ['name'=>'to_date','label'=>'Duty to date','type'=>'date','required'=>true],
                ['name'=>'attendance_days','label'=>'Total days attended','type'=>'number','required'=>true],
                ['name'=>'certificate_remarks','label'=>'Remarks','type'=>'textarea','required'=>false],
            ]],
            ['code'=>'feedback-scrutiny','name'=>'Examination Feedback & Scrutiny Report','category'=>'feedback_scrutiny','fields'=>[
                ['name'=>'examination_date','label'=>'Examination date','type'=>'date','required'=>true],
                ['name'=>'programme_subject','label'=>'Programme and subject / paper','type'=>'text','required'=>true],
                ['name'=>'laboratory_facilities','label'=>'Laboratory / infrastructure facilities','type'=>'textarea','required'=>true],
                ['name'=>'equipment_availability','label'=>'Equipment and resources availability','type'=>'textarea','required'=>true],
                ['name'=>'syllabus_coverage','label'=>'Syllabus coverage and adequacy','type'=>'textarea','required'=>true],
                ['name'=>'student_performance','label'=>'Student performance observations','type'=>'textarea','required'=>true],
                ['name'=>'irregularities','label'=>'Irregularities / issues, if any','type'=>'textarea','required'=>false],
                ['name'=>'recommendations','label'=>'Recommendations / improvements','type'=>'textarea','required'=>false],
            ]],
        ];
    }

    private function ensureStandardTemplates(int $institutionId, ?int $userId = null): void
    {
        foreach ($this->standardTemplates() as $item) {
            $exists = DB::table('external_person_form_templates')
                ->where('institution_id', $institutionId)->where('code', $item['code'])->exists();
            if ($exists) continue;
            DB::table('external_person_form_templates')->insert([
                'institution_id'=>$institutionId, 'code'=>$item['code'], 'name'=>$item['name'],
                'audience'=>'external_examiner', 'category'=>$item['category'], 'version'=>1,
                'schema'=>json_encode(['fields'=>$item['fields']]), 'is_active'=>true,
                'created_by'=>$userId, 'created_at'=>now(), 'updated_at'=>now(),
            ]);
        }
    }

    public function templates(Request $request)
    {
        $this->view($request);
        $this->ensureStandardTemplates($this->institution($request), $request->user()->id);
        $templates = DB::table('external_person_form_templates')
            ->where('institution_id', $this->institution($request))->orderBy('code')->orderByDesc('version')->get()
            ->map(function ($template) {
                $template->schema = json_decode($template->schema, true) ?? [];
                return $template;
            });
        return response()->json(['templates' => $templates]);
    }

    public function saveTemplate(Request $request)
    {
        $this->manage($request);
        $data = $request->validate([
            'code' => 'required|string|max:80|alpha_dash',
            'name' => 'required|string|max:180',
            'audience' => ['required', Rule::in(['external_examiner'])],
            'category' => ['required', Rule::in(['attendance_absentee','marks_statement','remuneration_tada','duty_certificate','feedback_scrutiny','other'])],
            'schema' => 'required|array|min:1',
        ]);
        $iid = $this->institution($request);
        $template = DB::transaction(function () use ($data, $iid, $request) {
            $latest = DB::table('external_person_form_templates')->where('institution_id', $iid)->where('code', $data['code'])->orderByDesc('version')->first();
            $version = $latest ? $latest->version + 1 : 1;
            DB::table('external_person_form_templates')->where('institution_id', $iid)->where('code', $data['code'])->update(['is_active' => false, 'updated_at' => now()]);
            $id = DB::table('external_person_form_templates')->insertGetId([
                'institution_id' => $iid, 'code' => $data['code'], 'name' => $data['name'],
                'audience' => $data['audience'], 'category' => $data['category'], 'version' => $version,
                'schema' => json_encode($data['schema']), 'is_active' => true, 'created_by' => $request->user()->id,
                'created_at' => now(), 'updated_at' => now(),
            ]);
            return DB::table('external_person_form_templates')->find($id);
        });
        return response()->json(['template' => $template], 201);
    }

    public function assignmentWorkspace(Request $request)
    {
        $person = $this->profile($request);
        $this->ensureStandardTemplates($this->institution($request));
        $assignments = ExternalExaminerAssignment::where('institution_id', $this->institution($request))
            ->whereHas('examiner', fn ($q) => $q->where('external_person_id', $person->id))
            ->with(['examiner:id,name,email'])
            ->orderByDesc('scheduled_date')->get();
        $templates = DB::table('external_person_form_templates')->where('institution_id', $this->institution($request))
            ->where('audience', 'external_examiner')->where('is_active', true)->orderBy('name')->get()
            ->map(function ($template) {
                $template->schema = json_decode($template->schema, true) ?? [];
                return $template;
            });
        $submissions = DB::table('external_person_form_submissions as s')
            ->join('external_person_form_templates as t', 't.id', '=', 's.template_id')
            ->where('s.institution_id', $this->institution($request))
            ->where('s.external_person_id', $person->id)
            ->whereIn('s.assignment_id', $assignments->pluck('id'))
            ->orderByDesc('s.id')
            ->select('s.id', 's.assignment_id', 's.template_id', 's.template_version', 's.payload', 's.status', 's.review_note', 's.submitted_at', 't.name as template_name', 't.category')
            ->get()->map(function ($submission) {
                $submission->payload = json_decode($submission->payload, true) ?? [];
                return $submission;
            });
        return response()->json(['profile' => $person, 'assignments' => $assignments, 'templates' => $templates, 'submissions' => $submissions]);
    }

    public function respond(Request $request, int $id)
    {
        $assignment = $this->ownAssignment($request, $id);
        $data = $request->validate([
            'response' => ['required', Rule::in(['accepted','declined','alternate_proposed'])],
            'note' => ['required_if:response,declined,alternate_proposed','nullable','string','max:2000'],
            'proposed_date' => ['required_if:response,alternate_proposed','nullable','date','after_or_equal:today'],
            'proposed_start_time' => ['required_if:response,alternate_proposed','nullable','date_format:H:i'],
            'proposed_end_time' => ['required_if:response,alternate_proposed','nullable','date_format:H:i','after:proposed_start_time'],
        ]);
        abort_unless($assignment->status === 'invited', 422, 'This invitation is no longer awaiting a response.');
        if ($data['response'] === 'alternate_proposed') {
            $conflict = ExternalExaminerAssignment::where('institution_id', $this->institution($request))
                ->where('examiner_id', $assignment->examiner_id)->whereDate('scheduled_date', $data['proposed_date'])
                ->whereNotIn('status', ['cancelled'])->where('id', '!=', $assignment->id)
                ->where(function ($q) use ($data) {
                    $q->whereNull('start_time')->orWhereNull('end_time')
                      ->orWhere(function ($overlap) use ($data) {
                          $overlap->where('start_time', '<', $data['proposed_end_time'])
                              ->where('end_time', '>', $data['proposed_start_time']);
                      });
                })->exists();
            abort_if($conflict, 422, 'The proposed time conflicts with another appointment.');
        }
        $assignment->update([
            'status' => $data['response'], 'responded_at' => now(), 'response_note' => $data['note'] ?? null,
            'proposed_date' => $data['proposed_date'] ?? null,
            'proposed_start_time' => $data['proposed_start_time'] ?? null,
            'proposed_end_time' => $data['proposed_end_time'] ?? null,
        ]);
        return response()->json(['assignment' => $assignment->fresh(), 'message' => 'Response recorded.']);
    }

    public function submitForm(Request $request, int $id)
    {
        $assignment = $this->ownAssignment($request, $id);
        $data = $request->validate(['template_id' => 'required|integer', 'payload' => 'required|array', 'submit' => 'sometimes|boolean']);
        $isSubmitting = $data['submit'] ?? true;
        abort_unless(in_array($assignment->status, ['approved', 'completed'], true), 422, 'Forms can be submitted only after the appointment is finalised by the institution.');
        $template = DB::table('external_person_form_templates')->where('institution_id', $this->institution($request))
            ->where('id', $data['template_id'])->where('audience', 'external_examiner')->where('is_active', true)->first();
        abort_unless($template, 404);
        $schema = is_string($template->schema) ? json_decode($template->schema, true) : (array) $template->schema;
        $fieldNames = array_values(array_filter(array_map(fn ($field) => $field['name'] ?? null, $schema['fields'] ?? [])));
        $unknownFields = array_diff(array_keys($data['payload']), $fieldNames);
        abort_if(count($unknownFields) > 0, 422, 'The submitted form contains fields that are not part of this form version.');
        foreach (($schema['fields'] ?? []) as $field) {
            $key = $field['name'] ?? null;
            if (!$key) continue;
            $value = $data['payload'][$key] ?? null;
            if ($isSubmitting && ($field['required'] ?? false) && ($value === null || $value === '' || $value === false)) {
                abort(422, ($field['label'] ?? $key).' is required.');
            }
            if ($value !== null && $value !== '' && ($field['type'] ?? '') === 'number' && !is_numeric($value)) {
                abort(422, ($field['label'] ?? $key).' must be numeric.');
            }
            if (($field['type'] ?? '') === 'checkbox' && !is_bool($value)) {
                abort(422, ($field['label'] ?? $key).' must be confirmed.');
            }
        }
        $person = $this->profile($request);
        $submissionId = DB::transaction(function () use ($request, $template, $data, $person, $assignment, $isSubmitting) {
            $submit = $isSubmitting;
            $existing = DB::table('external_person_form_submissions')->where('institution_id', $this->institution($request))
                ->where('assignment_id', $assignment->id)->where('template_id', $template->id)
                ->where('external_person_id', $person->id)->whereIn('status', ['draft', 'returned'])->orderByDesc('id')->lockForUpdate()->first();
            $values = [
                'template_version' => $template->version, 'payload' => json_encode($data['payload']),
                'status' => $submit ? 'submitted' : 'draft', 'submitted_at' => $submit ? now() : null,
                'review_note' => null, 'verified_by' => null, 'verified_at' => null, 'updated_at' => now(),
            ];
            if ($existing) {
                DB::table('external_person_form_submissions')->where('id', $existing->id)->update($values);
                $id = $existing->id;
            } else {
                $id = DB::table('external_person_form_submissions')->insertGetId($values + [
                    'institution_id' => $this->institution($request), 'template_id' => $template->id,
                    'external_person_id' => $person->id, 'assignment_id' => $assignment->id,
                    'created_at' => now(),
                ]);
            }
            if ($submit && $template->category === 'remuneration_tada') {
                $payload = $data['payload'];
                $daAmount = (float) ($payload['da_rate'] ?? 0) * (float) ($payload['da_days'] ?? 0);
                $assignment->update([
                    'honorarium' => (float) ($payload['honorarium_amount'] ?? 0),
                    'ta_amount' => (float) ($payload['travel_amount'] ?? 0),
                    'da_amount' => $daAmount,
                    'other_expenses' => (float) ($payload['other_expenses'] ?? 0),
                    'claim_status' => 'submitted',
                    'claim_submitted_at' => now()->toDateString(),
                ]);
            }
            return $id;
        });
        $this->audit($request, $isSubmitting ? 'form_submitted' : 'form_draft_saved', $assignment->id, (int) $submissionId, ['template_id' => (int) $template->id, 'template_version' => (int) $template->version]);
        return response()->json(['submission' => DB::table('external_person_form_submissions')->find($submissionId), 'message' => $isSubmitting ? 'Form submitted.' : 'Draft saved.'], 201);
    }

    public function uploadDocument(Request $request, int $id)
    {
        $assignment = $this->ownAssignment($request, $id);
        $data = $request->validate([
            'document_type' => ['required', Rule::in(['attendance_absentee','marks_statement','remuneration_tada','duty_certificate','feedback_scrutiny','supporting_document'])],
            'file' => 'required|file|mimes:pdf,jpg,jpeg,png|max:10240',
        ]);
        $person = $this->profile($request);
        $file = $data['file'];
        $path = $file->store("institutions/{$this->institution($request)}/external-examiners/{$assignment->id}", 'private');
        $id = DB::table('external_examiner_documents')->insertGetId([
            'institution_id' => $this->institution($request), 'assignment_id' => $assignment->id,
            'external_person_id' => $person->id, 'document_type' => $data['document_type'],
            'original_name' => $file->getClientOriginalName(), 'storage_path' => $path,
            'mime_type' => $file->getMimeType(), 'size_bytes' => $file->getSize(),
            'status' => 'submitted', 'uploaded_by' => $request->user()->id,
            'created_at' => now(), 'updated_at' => now(),
        ]);
        return response()->json(['document' => DB::table('external_examiner_documents')->find($id)], 201);
    }

    public function documents(Request $request, int $id)
    {
        $this->manage($request);
        $assignment = ExternalExaminerAssignment::where('institution_id', $this->institution($request))->findOrFail($id);
        return response()->json(['documents' => DB::table('external_examiner_documents')->where('institution_id', $this->institution($request))->where('assignment_id', $assignment->id)->orderByDesc('id')->get()]);
    }

    public function reviewDocument(Request $request, int $id)
    {
        $this->manage($request);
        $data = $request->validate(['status' => ['required', Rule::in(['verified','rejected'])], 'review_note' => 'nullable|string|max:2000']);
        $doc = DB::table('external_examiner_documents')->where('institution_id', $this->institution($request))->where('id', $id)->first();
        abort_unless($doc, 404);
        DB::table('external_examiner_documents')->where('id', $id)->update([
            'status' => $data['status'], 'review_note' => $data['review_note'] ?? null,
            'verified_by' => $request->user()->id, 'verified_at' => now(), 'updated_at' => now(),
        ]);
        return response()->json(['document' => DB::table('external_examiner_documents')->find($id)]);
    }

    public function confirmJointVerification(Request $request, int $id)
    {
        $assignment = $this->ownAssignment($request, $id);
        $data = $request->validate(['verification_type' => ['required', Rule::in(['marks_statement','attendance_absentee'])], 'note' => 'nullable|string|max:2000']);
        DB::table('external_examiner_verifications')->updateOrInsert(
            ['assignment_id' => $assignment->id, 'external_person_id' => $this->profile($request)->id, 'verification_type' => $data['verification_type']],
            ['institution_id' => $this->institution($request), 'status' => 'confirmed', 'note' => $data['note'] ?? null, 'confirmed_at' => now(), 'created_at' => now(), 'updated_at' => now()]
        );
        return response()->json(['message' => 'Your confirmation has been recorded.']);
    }
    public function submissions(Request $request, int $id)
    {
        $this->manage($request);
        $assignment = ExternalExaminerAssignment::where('institution_id', $this->institution($request))->findOrFail($id);
        return response()->json(['submissions' => DB::table('external_person_form_submissions')
            ->where('institution_id', $this->institution($request))->where('assignment_id', $assignment->id)
            ->orderByDesc('id')->get()]);
    }


    public function allSubmissions(Request $request)
    {
        $this->view($request);
        return response()->json(['submissions' => DB::table('external_person_form_submissions as s')
            ->join('external_person_form_templates as t', 't.id', '=', 's.template_id')
            ->leftJoin('external_person_profiles as p', 'p.id', '=', 's.external_person_id')
            ->where('s.institution_id', $this->institution($request))
            ->orderByDesc('s.created_at')
            ->select('s.*', 't.name as template_name', 't.category', 'p.name as examiner_name')
            ->limit(300)->get()->map(function ($submission) {
                $submission->payload = json_decode($submission->payload, true) ?? [];
                return $submission;
            })]);
    }

    public function reviewSubmission(Request $request, int $id)
    {
        $this->manage($request);
        $data = $request->validate([
            'status' => ['required', Rule::in(['verified','returned','rejected'])],
            'review_note' => [Rule::requiredIf(fn () => in_array($request->input('status'), ['returned','rejected'], true)), 'nullable', 'string', 'max:2000'],
        ]);
        $submission = DB::table('external_person_form_submissions')->where('institution_id', $this->institution($request))->where('id', $id)->first();
        abort_unless($submission, 404);
        abort_unless($submission->status === 'submitted', 422, 'Only submitted forms can be reviewed.');
        DB::table('external_person_form_submissions')->where('id', $id)->update([
            'status' => $data['status'], 'review_note' => $data['review_note'] ?? null,
            'verified_by' => $request->user()->id, 'verified_at' => now(), 'updated_at' => now(),
        ]);
        $this->audit($request, 'form_'.$data['status'], (int) $submission->assignment_id, $id, ['review_note' => $data['review_note'] ?? null]);
        return response()->json(['submission' => DB::table('external_person_form_submissions')->find($id)]);
    }

    public function staffConfirmJointVerification(Request $request, int $id)
    {
        $this->manage($request);
        $data = $request->validate([
            'external_person_id' => 'required|integer',
            'verification_type' => ['required', Rule::in(['marks_statement','attendance_absentee'])],
            'note' => 'nullable|string|max:2000',
            'submission_id' => 'nullable|integer',
        ]);
        $assignment = ExternalExaminerAssignment::where('institution_id', $this->institution($request))->findOrFail($id);
        $examiner = DB::table('external_examiners')->where('institution_id', $this->institution($request))->where('id', $assignment->examiner_id)->first();
        abort_unless($examiner && (int) $examiner->external_person_id === (int) $data['external_person_id'], 422, 'The examiner does not belong to this assignment.');
        DB::table('external_examiner_verifications')->updateOrInsert(
            ['assignment_id' => $assignment->id, 'external_person_id' => $data['external_person_id'], 'verification_type' => $data['verification_type']],
            ['institution_id' => $this->institution($request), 'status' => 'confirmed', 'note' => $data['note'] ?? null, 'confirmed_at' => now(), 'created_at' => now(), 'updated_at' => now()]
        );
        return response()->json(['message' => 'Institution-side confirmation recorded.']);
    }


    /** Queue an approved remuneration claim for Finance without posting accounting entries here. */
    public function handoffClaimToFinance(Request $request, int $id)
    {
        $this->manage($request);
        $submission = DB::table('external_person_form_submissions as s')
            ->join('external_person_form_templates as t', 't.id', '=', 's.template_id')
            ->where('s.institution_id', $this->institution($request))
            ->where('s.id', $id)
            ->select('s.*', 't.category')
            ->first();
        abort_unless($submission, 404);
        abort_unless($submission->category === 'remuneration_tada', 422, 'Only remuneration claims can be handed to Finance.');
        abort_unless($submission->status === 'verified', 422, 'The claim must be verified before Finance handoff.');
        $assignment = ExternalExaminerAssignment::where('institution_id', $this->institution($request))
            ->whereKey($submission->assignment_id)->firstOrFail();
        abort_unless($assignment->status === 'completed', 422, 'The examination must be marked completed before claim handoff.');
        abort_unless($assignment->claim_status === 'submitted', 422, 'The assignment claim must be submitted.');

        $handoff = DB::transaction(function () use ($request, $submission, $assignment) {
            $existing = DB::table('external_examiner_finance_handoffs')
                ->where('institution_id', $this->institution($request))
                ->where('submission_id', $submission->id)->lockForUpdate()->first();
            abort_if($existing, 422, 'This claim has already been handed to Finance.');
            $amount = (float) $assignment->honorarium + (float) $assignment->ta_amount
                + (float) $assignment->da_amount + (float) $assignment->other_expenses;
            $handoffId = DB::table('external_examiner_finance_handoffs')->insertGetId([
                'institution_id' => $this->institution($request),
                'assignment_id' => $assignment->id,
                'submission_id' => $submission->id,
                'external_person_id' => $submission->external_person_id,
                'amount' => $amount,
                'status' => 'pending',
                'reference' => 'EE-' . $this->institution($request) . '-' . $assignment->id . '-' . $submission->id,
                'handed_off_by' => $request->user()->id,
                'handed_off_at' => now(),
                'created_at' => now(), 'updated_at' => now(),
            ]);
            return DB::table('external_examiner_finance_handoffs')->find($handoffId);
        });
        $this->audit($request, 'claim_handed_to_finance', (int) $assignment->id, (int) $submission->id, ['handoff_id' => $handoff->id, 'amount' => $handoff->amount]);
        return response()->json(['handoff' => $handoff, 'message' => 'Verified claim handed to Finance.'], 201);
    }

    /** Finance-side queue and payment updates; no journal is posted by this workflow. */
    public function financeHandoffs(Request $request)
    {
        abort_unless($request->user()->isInstitutionAdmin()
            || $request->user()->hasRole('finance_officer')
            || $request->user()->hasPermission('finance.view')
            || $request->user()->hasPermission('finance.manage'), 403);
        $rows = DB::table('external_examiner_finance_handoffs as h')
            ->join('external_examiner_assignments as a', 'a.id', '=', 'h.assignment_id')
            ->leftJoin('external_examiners as e', 'e.id', '=', 'a.examiner_id')
            ->where('h.institution_id', $this->institution($request))
            ->orderByDesc('h.handed_off_at')
            ->select('h.*', 'a.title as examination_title', 'a.scheduled_date', 'e.name as examiner_name')
            ->get();
        return response()->json(['handoffs' => $rows]);
    }

    public function updateFinanceHandoff(Request $request, int $id)
    {
        abort_unless($request->user()->isInstitutionAdmin()
            || $request->user()->hasRole('finance_officer')
            || $request->user()->hasPermission('finance.manage'), 403);
        $data = $request->validate([
            'status' => ['required', Rule::in(['processing', 'paid', 'rejected'])],
            'payment_reference' => 'required_if:status,paid|nullable|string|max:120',
            'note' => 'nullable|string|max:2000',
        ]);
        $handoff = DB::table('external_examiner_finance_handoffs')
            ->where('institution_id', $this->institution($request))->where('id', $id)->first();
        abort_unless($handoff, 404);
        $allowed = ['pending' => ['processing', 'rejected'], 'processing' => ['paid', 'rejected']];
        abort_unless(in_array($data['status'], $allowed[$handoff->status] ?? [], true), 422, 'Invalid Finance handoff transition.');
        DB::transaction(function () use ($request, $data, $handoff) {
            DB::table('external_examiner_finance_handoffs')->where('id', $handoff->id)->update([
                'status' => $data['status'], 'payment_reference' => $data['payment_reference'] ?? null,
                'note' => $data['note'] ?? null, 'processed_by' => $request->user()->id,
                'processed_at' => now(), 'updated_at' => now(),
            ]);
            if ($data['status'] === 'paid') {
                ExternalExaminerAssignment::where('institution_id', $this->institution($request))
                    ->whereKey($handoff->assignment_id)->update([
                        'claim_status' => 'paid', 'payment_reference' => $data['payment_reference'],
                        'paid_at' => now()->toDateString(),
                    ]);
            } elseif ($data['status'] === 'rejected') {
                ExternalExaminerAssignment::where('institution_id', $this->institution($request))
                    ->whereKey($handoff->assignment_id)->update(['claim_status' => 'rejected']);
            }
        });
        $this->audit($request, 'finance_claim_'.$data['status'], (int) $handoff->assignment_id, (int) $handoff->submission_id, ['handoff_id' => $handoff->id, 'payment_reference' => $data['payment_reference'] ?? null, 'note' => $data['note'] ?? null]);
        return response()->json(['handoff' => DB::table('external_examiner_finance_handoffs')->find($handoff->id)]);
    }


    /** Operational dashboard and institution-scoped reporting summary. */
    public function operationsReport(Request $request)
    {
        $this->view($request);
        $iid = $this->institution($request);
        $assignments = DB::table('external_examiner_assignments')->where('institution_id', $iid);
        $submissions = DB::table('external_person_form_submissions')->where('institution_id', $iid);
        $handoffs = DB::table('external_examiner_finance_handoffs')->where('institution_id', $iid);
        return response()->json([
            'summary' => [
                'examiners' => DB::table('external_examiners')->where('institution_id', $iid)->where('is_active', true)->count(),
                'appointments_total' => (clone $assignments)->count(),
                'appointments_pending' => (clone $assignments)->whereIn('status', ['draft','invited','alternate_proposed'])->count(),
                'appointments_completed' => (clone $assignments)->where('status', 'completed')->count(),
                'forms_pending_review' => (clone $submissions)->where('status', 'submitted')->count(),
                'forms_returned' => (clone $submissions)->where('status', 'returned')->count(),
                'claims_pending_finance' => (clone $handoffs)->whereIn('status', ['pending','processing'])->count(),
                'claims_paid' => (clone $handoffs)->where('status', 'paid')->count(),
                'claims_paid_amount' => (float) (clone $handoffs)->where('status', 'paid')->sum('amount'),
            ],
            'appointment_status' => (clone $assignments)->select('status', DB::raw('COUNT(*) as total'))->groupBy('status')->orderBy('status')->get(),
            'form_status' => (clone $submissions)->select('status', DB::raw('COUNT(*) as total'))->groupBy('status')->orderBy('status')->get(),
            'claim_status' => (clone $handoffs)->select('status', DB::raw('COUNT(*) as total'), DB::raw('SUM(amount) as amount'))->groupBy('status')->orderBy('status')->get(),
        ]);
    }

    /** Read-only print data for a verified/approved submission. The client renders an institution-branded print view. */
    public function printableRecord(Request $request, int $id)
    {
        $this->view($request);
        $submission = DB::table('external_person_form_submissions as s')
            ->join('external_person_form_templates as t', 't.id', '=', 's.template_id')
            ->leftJoin('external_person_profiles as p', 'p.id', '=', 's.external_person_id')
            ->leftJoin('external_examiner_assignments as a', 'a.id', '=', 's.assignment_id')
            ->where('s.institution_id', $this->institution($request))->where('s.id', $id)
            ->select('s.*', 't.name as template_name', 't.category', 't.schema', 'p.name as examiner_name', 'a.title as examination_title', 'a.scheduled_date', 'a.programme', 'a.department', 'a.venue')
            ->first();
        abort_unless($submission, 404);
        abort_unless(in_array($submission->status, ['verified','approved'], true), 422, 'Only verified records can be printed as approved records.');
        $submission->payload = json_decode($submission->payload, true) ?? [];
        $submission->schema = json_decode($submission->schema, true) ?? [];
        $institution = DB::table('institutions')->where('id', $this->institution($request))->first(['name', 'logo_path']);
        $submission->institution_name = $institution->name ?? 'Institution';
        $submission->institution_logo_url = !empty($institution?->logo_path) ? Storage::disk('public')->url($institution->logo_path) : null;
        $submission->signoffs = DB::table('external_examiner_signoffs')->where('institution_id', $this->institution($request))
            ->where('assignment_id', $submission->assignment_id)->where(function ($q) use ($id) { $q->whereNull('submission_id')->orWhere('submission_id', $id); })
            ->orderBy('signatory_type')->get();
        return response()->json(['record' => $submission]);
    }

    /** Separate examiner and institutional sign-offs; each is retained independently. */
    public function signoff(Request $request, int $id)
    {
        $data = $request->validate([
            'signoff_type' => ['required', Rule::in(['attendance_absentee','marks_statement','remuneration_tada','duty_certificate','feedback_scrutiny','final_record'])],
            'note' => 'nullable|string|max:2000',
            'submission_id' => 'nullable|integer',
        ]);
        $assignment = ExternalExaminerAssignment::where('institution_id', $this->institution($request))->findOrFail($id);
        abort_unless(in_array($assignment->status, ['approved', 'completed'], true), 422, 'Sign-off is available only after appointment approval.');
        if ($request->user()->hasRole('external_examiner')) {
            $person = $this->profile($request);
            abort_unless($assignment->examiner()->where('external_person_id', $person->id)->exists(), 403);
            $type = 'examiner';
            $personId = $person->id;
        } else {
            $this->manage($request);
            $type = 'institution';
            $personId = null;
        }
        $submissionId = $request->input('submission_id');
        if ($submissionId) {
            $exists = DB::table('external_person_form_submissions')->where('institution_id', $this->institution($request))
                ->where('assignment_id', $assignment->id)->where('id', $submissionId)->exists();
            abort_unless($exists, 422, 'Submission does not belong to this appointment.');
        }
        $signoff = DB::table('external_examiner_signoffs')->updateOrInsert(
            ['institution_id' => $this->institution($request), 'assignment_id' => $assignment->id, 'submission_id' => $submissionId, 'signatory_type' => $type, 'signoff_type' => $data['signoff_type']],
            ['signatory_user_id' => $request->user()->id, 'external_person_id' => $personId, 'status' => 'confirmed', 'note' => $data['note'] ?? null, 'signed_at' => now(), 'updated_at' => now(), 'created_at' => now()]
        );
        $this->audit($request, $type.'_signoff', $assignment->id, $submissionId ? (int) $submissionId : null, ['signoff_type' => $data['signoff_type']]);
        return response()->json(['message' => ucfirst($type).' sign-off recorded.']);
    }

    public function auditTrail(Request $request, int $id)
    {
        $this->view($request);
        $assignment = ExternalExaminerAssignment::where('institution_id', $this->institution($request))->findOrFail($id);
        return response()->json(['events' => DB::table('external_examiner_audit_events as ev')->leftJoin('users as u', 'u.id', '=', 'ev.actor_user_id')
            ->where('ev.institution_id', $this->institution($request))->where('ev.assignment_id', $assignment->id)
            ->orderBy('ev.created_at')->select('ev.*', 'u.name as actor_name')->get()->map(function ($event) { $event->details = json_decode($event->details, true) ?? []; return $event; })]);
    }

    public function rateSettings(Request $request)
    {
        $this->view($request);
        return response()->json(['rates' => DB::table('external_examiner_rate_settings')->where('institution_id', $this->institution($request))->where('is_active', true)->orderBy('assessment_type')->orderByDesc('effective_from')->get()]);
    }

    public function saveRateSetting(Request $request)
    {
        $this->manage($request);
        $data = $request->validate([
            'assessment_type' => 'required|string|max:40', 'honorarium_rate' => 'required|numeric|min:0',
            'ta_rate' => 'required|numeric|min:0', 'da_rate' => 'required|numeric|min:0',
            'effective_from' => 'required|date', 'effective_to' => 'nullable|date|after_or_equal:effective_from',
        ]);
        $overlap = DB::table('external_examiner_rate_settings')->where('institution_id', $this->institution($request))
            ->where('assessment_type', $data['assessment_type'])->where('is_active', true)
            ->where(function ($q) use ($data) { $q->whereNull('effective_to')->orWhereDate('effective_to', '>=', $data['effective_from']); })
            ->where(function ($q) use ($data) { if (!empty($data['effective_to'])) $q->whereDate('effective_from', '<=', $data['effective_to']); })
            ->exists();
        abort_if($overlap, 422, 'An active rate already overlaps this effective period. Close the previous rate period first.');
        $id = DB::table('external_examiner_rate_settings')->insertGetId($data + [
            'institution_id' => $this->institution($request), 'is_active' => true,
            'created_by' => $request->user()->id, 'created_at' => now(), 'updated_at' => now(),
        ]);
        $this->audit($request, 'rate_setting_created', null, null, ['rate_id' => $id, 'assessment_type' => $data['assessment_type']]);
        return response()->json(['rate' => DB::table('external_examiner_rate_settings')->find($id)], 201);
    }

}
