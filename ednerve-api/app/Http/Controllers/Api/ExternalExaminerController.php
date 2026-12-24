<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ExternalExaminer;
use App\Models\ExternalExaminerAssignment;
use App\Models\ExternalPersonProfile;
use App\Models\ExternalPersonEmailChange;
use App\Models\User;
use App\Services\AuditService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class ExternalExaminerController extends Controller
{
    private function institution(Request $request): int { return (int) $request->user()->institution_id; }
    private function recordOperationsAudit(Request $request, string $event, ?int $assignmentId, array $details = []): void
    {
        DB::table('external_examiner_audit_events')->insert([
            'institution_id' => $this->institution($request), 'assignment_id' => $assignmentId,
            'submission_id' => null, 'actor_user_id' => $request->user()->id,
            'event' => $event, 'details' => json_encode($details), 'created_at' => now(),
        ]);
    }
    private function authorizeView(Request $request): void
    {
        abort_unless($request->user()->isInstitutionAdmin() || $request->user()->hasRole('examination_officer') || $request->user()->hasRole('registrar') || $request->user()->hasPermission('external_examiners.view') || $request->user()->hasPermission('examinations.view'), 403);
    }
    private function authorizeManage(Request $request): void
    {
        abort_unless($request->user()->isInstitutionAdmin() || $request->user()->hasRole('examination_officer') || $request->user()->hasPermission('external_examiners.manage') || $request->user()->hasPermission('examinations.manage'), 403);
    }
    private function authorizeClaimManage(Request $request): void
    {
        abort_unless($request->user()->isInstitutionAdmin() || $request->user()->hasRole('examination_officer') || $request->user()->hasPermission('external_examiners.manage') || $request->user()->hasPermission('examinations.manage') || $request->user()->hasPermission('finance.accounting.manage') || $request->user()->hasPermission('finance.record_payments'), 403);
    }
    public function index(Request $request)
    {
        $this->authorizeView($request); $iid = $this->institution($request);
        $examiners = ExternalExaminer::where('institution_id',$iid)->withCount('assignments')->orderBy('name')->get();
        $assignments = ExternalExaminerAssignment::where('institution_id',$iid)->with('examiner.externalPerson.user')->orderByDesc('scheduled_date')->orderByDesc('id')->limit(300)->get();
        return response()->json(compact('examiners','assignments'));
    }
    public function storeExaminer(Request $request)
    {
        $this->authorizeManage($request); $iid = $this->institution($request);
        $data = $request->validate([
            'examiner_type' => ['required', Rule::in(['internal', 'external'])],
            'name' => 'required|string|max:180', 'email' => ['required', 'email', 'max:190', Rule::unique('external_person_profiles', 'contact_email')->where('institution_id', $iid)],
            'phone' => 'nullable|string|max:40', 'designation' => 'nullable|string|max:160',
            'organisation' => 'nullable|string|max:180', 'department' => 'nullable|string|max:160',
            'expertise' => 'nullable|string|max:5000', 'qualification' => 'nullable|string|max:255',
            'city' => 'nullable|string|max:100', 'state' => 'nullable|string|max:100',
            'country' => 'nullable|string|max:100', 'bank_details' => 'nullable|array',
            'is_active' => 'sometimes|boolean', 'notes' => 'nullable|string|max:5000',
        ]);
        $email = strtolower(trim($data['email']));
        $existingUser = \App\Models\User::where('email', $email)->first();
        abort_if($existingUser && (!$existingUser->isInstitutionUser() || (int) $existingUser->institution_id !== $iid), 422, 'This email is already registered to another account or institution.');
        $examiner = DB::transaction(function () use ($data, $iid, $email, $existingUser) {
            $person = ExternalPersonProfile::where('institution_id', $iid)->where('user_id', $existingUser?->id)->first();
            if (! $person) {
                $person = ExternalPersonProfile::updateOrCreate(
                ['institution_id' => $iid, 'contact_email' => $email],
                ['user_id' => null, 'person_type' => 'external_examiner', 'name' => $data['name'],
                 'phone' => $data['phone'] ?? null, 'designation' => $data['designation'] ?? null,
                 'organisation' => $data['organisation'] ?? null, 'department' => $data['department'] ?? null,
                 'expertise' => $data['expertise'] ?? null, 'qualification' => $data['qualification'] ?? null,
                 'city' => $data['city'] ?? null, 'state' => $data['state'] ?? null,
                 'country' => $data['country'] ?? 'India', 'is_active' => $data['is_active'] ?? true]
                );
            }
            $examinerData = $data;
            unset($examinerData['email']);
            return ExternalExaminer::create([...$examinerData, 'institution_id' => $iid, 'external_person_id' => $person->id]);
        });
        return response()->json(['examiner' => $examiner->load('externalPerson.user'), 'message' => 'Examiner created.'], 201);
    }

    public function updateExaminer(Request $request, int $id)
    {
        $this->authorizeManage($request); $iid = $this->institution($request);
        $examiner = ExternalExaminer::where('institution_id', $iid)->with('externalPerson.user')->findOrFail($id);
        $data = $request->validate([
            'examiner_type' => ['sometimes', Rule::in(['internal', 'external'])],
            'name' => 'sometimes|required|string|max:180', 'email' => ['sometimes', 'required', 'email', 'max:190'],
            'phone' => 'nullable|string|max:40', 'designation' => 'nullable|string|max:160',
            'organisation' => 'nullable|string|max:180', 'department' => 'nullable|string|max:160',
            'expertise' => 'nullable|string|max:5000', 'qualification' => 'nullable|string|max:255',
            'city' => 'nullable|string|max:100', 'state' => 'nullable|string|max:100',
            'country' => 'nullable|string|max:100', 'bank_details' => 'nullable|array',
            'is_active' => 'sometimes|boolean', 'notes' => 'nullable|string|max:5000',
        ]);

        $person = $examiner->externalPerson;
        abort_unless($person, 422, 'The examiner identity profile is missing.');
        $emailChange = null;
        $supersededChanges = [];
        $oldEmail = $person->user?->email ?? $person->contact_email;
        $newEmail = isset($data['email']) ? strtolower(trim($data['email'])) : null;

        DB::transaction(function () use ($examiner, $person, $data, $iid, $request, $oldEmail, $newEmail, &$emailChange, &$supersededChanges) {
            $lockedPerson = ExternalPersonProfile::where('institution_id', $iid)->whereKey($person->id)->lockForUpdate()->firstOrFail();
            $user = $lockedPerson->user_id ? User::whereKey($lockedPerson->user_id)->lockForUpdate()->first() : null;
            if ($newEmail !== null && strcasecmp((string) $oldEmail, $newEmail) !== 0) {
                $duplicate = User::where('email', $newEmail)->when($user, fn ($q) => $q->where('id', '!=', $user->id))->exists();
                abort_if($duplicate, 422, 'This email is already registered to another account.');
                $profileDuplicate = ExternalPersonProfile::where('institution_id', $iid)
                    ->where('contact_email', $newEmail)->where('id', '!=', $lockedPerson->id)->exists();
                abort_if($profileDuplicate, 422, 'This email is already used by another external person in this institution.');

                if ($user) {
                    $supersededChanges = ExternalPersonEmailChange::where('external_person_id', $lockedPerson->id)
                        ->whereNull('verified_at')->whereNull('superseded_at')->get();
                    foreach ($supersededChanges as $superseded) {
                        $superseded->update(['superseded_at' => now()]);
                    }
                    $user->forceFill(['email' => $newEmail, 'email_verified_at' => null])->save();
                    $lockedPerson->contact_email = $newEmail;
                    $emailChange = ExternalPersonEmailChange::create([
                        'institution_id' => $iid, 'external_person_id' => $lockedPerson->id,
                        'user_id' => $user->id, 'old_email' => $oldEmail, 'new_email' => $newEmail,
                        'requested_by' => $request->user()->id,
                        'token_hash' => hash('sha256', $rawToken = Str::random(64)),
                        'expires_at' => now()->addMinutes(60),
                    ]);
                    $emailChange->setAttribute('plain_token', $rawToken);
                } else {
                    $lockedPerson->contact_email = $newEmail;
                }
            }
            $profileFields = ['name', 'phone', 'designation', 'organisation', 'department', 'expertise', 'qualification', 'city', 'state', 'country', 'is_active'];
            $lockedPerson->fill(array_intersect_key($data, array_flip($profileFields)))->save();
            $examinerData = $data;
            unset($examinerData['email']);
            $examiner->fill($examinerData)->save();
        });

        foreach ($supersededChanges as $superseded) {
            app(AuditService::class)->record($request, 'external_person.email_change.superseded', 'external_people', $superseded, ['email' => $superseded->old_email], ['email' => $superseded->new_email], 'A pending verification was superseded by a newer email change.', $iid);
        }

        if ($emailChange) {
            $token = $emailChange->getAttribute('plain_token');
            $url = rtrim(config('services.frontend_url') ?: config('app.url'), '/') . '/external/verify-email?token=' . urlencode($token);
            try {
                \Illuminate\Support\Facades\Mail::raw(
                    "A change to your OolaEdNerve sign-in email was requested. Confirm the new address using this secure link within 60 minutes:\\n\\n{$url}\\n\\nIf you did not expect this change, contact your institution administrator.",
                    fn ($message) => $message->to($newEmail)->subject('Verify your new OolaEdNerve email address')
                );
            } catch (\Throwable $e) {
                report($e);
                $emailChange->delete();
                app(AuditService::class)->record($request, 'external_person.email_change.delivery_failed', 'external_people', $person, ['email' => $oldEmail], ['email' => $newEmail], 'Verification email could not be delivered.', $iid);
                return response()->json(['message' => 'The email was changed but verification delivery failed. Ask the administrator to retry the email change.'], 503);
            }
            app(AuditService::class)->record($request, 'external_person.email_change.requested', 'external_people', $person, ['email' => $oldEmail], ['email' => $newEmail, 'verification_expires_at' => $emailChange->expires_at?->toISOString()], 'New sign-in email set; verification sent.', $iid);
        }

        return response()->json([
            'examiner' => $examiner->fresh()->load('externalPerson.user'),
            'message' => $emailChange ? 'Examiner updated. Verification link sent to the new email address.' : 'Examiner and linked identity updated.',
            'email_verification_pending' => (bool) $emailChange,
        ]);
    }

    public function storeAssignment(Request $request)
    {
        $this->authorizeManage($request); $iid=$this->institution($request);
        $data=$request->validate(['examiner_id'=>['required','integer',Rule::exists('external_examiners','id')->where('institution_id',$iid)->where('is_active',true)],'exam_id'=>['nullable','integer',Rule::exists('exams','id')->where('institution_id',$iid)],'assessment_type'=>['required',Rule::in(['practical','project','viva','dissertation','other'])],'title'=>'required|string|max:180','programme'=>'nullable|string|max:180','department'=>'nullable|string|max:160','scheduled_date'=>'nullable|date','start_time'=>'nullable|date_format:H:i','end_time'=>'nullable|date_format:H:i|after:start_time','venue'=>'nullable|string|max:180','candidate_count'=>'nullable|integer|min:0|max:10000','honorarium'=>'nullable|numeric|min:0|max:9999999999','ta_amount'=>'nullable|numeric|min:0|max:9999999999','da_amount'=>'nullable|numeric|min:0|max:9999999999','other_expenses'=>'nullable|numeric|min:0|max:9999999999','remarks'=>'nullable|string|max:5000']);
        $this->assertNoScheduleConflict($iid, (int) $data['examiner_id'], $data['scheduled_date'] ?? null, $data['start_time'] ?? null, $data['end_time'] ?? null);
        $assignment=ExternalExaminerAssignment::create([...$data,'institution_id'=>$iid,'created_by'=>$request->user()->id]);
        $this->recordOperationsAudit($request, 'appointment_created', $assignment->id, ['examiner_id' => $assignment->examiner_id, 'title' => $assignment->title]);
        return response()->json(['assignment'=>$assignment->load('examiner'),'message'=>'Examiner assignment created.'],201);
    }
    public function updateAssignment(Request $request,int $id)
    {
        $this->authorizeManage($request); $iid=$this->institution($request); $assignment=ExternalExaminerAssignment::where('institution_id',$iid)->findOrFail($id);
        $data=$request->validate(['scheduled_date'=>'nullable|date','start_time'=>'nullable|date_format:H:i','end_time'=>'nullable|date_format:H:i|after:start_time','venue'=>'nullable|string|max:180','candidate_count'=>'sometimes|integer|min:0|max:10000','honorarium'=>'sometimes|numeric|min:0','ta_amount'=>'sometimes|numeric|min:0','da_amount'=>'sometimes|numeric|min:0','other_expenses'=>'sometimes|numeric|min:0','remarks'=>'nullable|string|max:5000']);
        $this->assertNoScheduleConflict($iid, (int) $assignment->examiner_id, $data['scheduled_date'] ?? $assignment->scheduled_date?->format('Y-m-d'), $data['start_time'] ?? $assignment->start_time, $data['end_time'] ?? $assignment->end_time, $assignment->id);
        $before=$assignment->only(array_keys($data)); $assignment->update($data); $this->recordOperationsAudit($request, 'appointment_updated', $assignment->id, ['before' => $before, 'after' => $data]); app(AuditService::class)->record($request,'external_examiner.appointment.updated','external_examiner_assignments',$assignment->fresh(),$before,$data,'Appointment schedule or terms updated.',$iid); return response()->json(['assignment'=>$assignment->fresh()->load('examiner'),'message'=>'Assignment updated.']);
    }
    public function transition(Request $request,int $id,string $action)
    {
        $this->authorizeManage($request); $iid=$this->institution($request); $assignment=ExternalExaminerAssignment::where('institution_id',$iid)->findOrFail($id);
        $allowed=['invite'=>['draft','declined'],'approve'=>['accepted','alternate_proposed'],'complete'=>['approved'],'cancel'=>['draft','invited','accepted','approved'],'submit-claim'=>['completed']];
        abort_unless(isset($allowed[$action]) && in_array($assignment->status,$allowed[$action],true),422,'This workflow transition is not permitted.');
        DB::transaction(function() use($assignment,$action,$request) {
            if($action==='invite'){ $assignment->status='invited'; $assignment->invited_at=now(); }
            if($action==='approve'){ abort_if($assignment->created_by===$request->user()->id,422,'The creator cannot approve their own assignment.'); if($assignment->status==='alternate_proposed'){ $this->assertNoScheduleConflict((int)$assignment->institution_id,(int)$assignment->examiner_id,$assignment->proposed_date?->format('Y-m-d'),$assignment->proposed_start_time,$assignment->proposed_end_time,$assignment->id); $assignment->scheduled_date=$assignment->proposed_date; $assignment->start_time=$assignment->proposed_start_time; $assignment->end_time=$assignment->proposed_end_time; } $assignment->status='approved'; $assignment->approved_by=$request->user()->id; $assignment->finalised_at=now(); }
            if($action==='complete') $assignment->status='completed';
            if($action==='cancel') $assignment->status='cancelled';
            if($action==='submit-claim'){ $assignment->claim_status='submitted'; $assignment->claim_submitted_at=now()->toDateString(); }
            $assignment->save();
        });
        $this->recordOperationsAudit($request, 'appointment_'.$action, $assignment->id, ['status' => $assignment->status]);
        app(AuditService::class)->record($request,'external_examiner.appointment.'.$action,'external_examiner_assignments',$assignment->fresh(),null,['status'=>$assignment->status],'Appointment workflow transition.',$iid); return response()->json(['assignment'=>$assignment->fresh()->load('examiner'),'message'=>'Workflow updated.']);
    }
    public function respond(Request $request,int $id)
    {
        $iid=$this->institution($request);
        $data=$request->validate([
            'response'=>['required',Rule::in(['accepted','declined','alternate_proposed'])],
            'note'=>['required_if:response,declined,alternate_proposed','nullable','string','max:2000'],
            'proposed_date'=>['required_if:response,alternate_proposed','nullable','date','after_or_equal:today'],
            'proposed_start_time'=>['required_if:response,alternate_proposed','nullable','date_format:H:i'],
            'proposed_end_time'=>['required_if:response,alternate_proposed','nullable','date_format:H:i','after:proposed_start_time'],
        ]);
        $assignment=ExternalExaminerAssignment::where('institution_id',$iid)->whereHas('examiner.externalPerson', fn ($q) => $q->where('user_id', $request->user()->id))->lockForUpdate()->findOrFail($id);
        abort_unless($assignment->status==='invited',422,'This invitation is no longer awaiting a response.');
        if($data['response']==='alternate_proposed') $this->assertNoScheduleConflict($iid,(int)$assignment->examiner_id,$data['proposed_date'],$data['proposed_start_time'],$data['proposed_end_time'],$assignment->id);
        $assignment->update([
            'status'=>$data['response'], 'responded_at'=>now(), 'response_note'=>$data['note']??null,
            'proposed_date'=>$data['proposed_date']??null,'proposed_start_time'=>$data['proposed_start_time']??null,'proposed_end_time'=>$data['proposed_end_time']??null,
        ]);
        $this->recordOperationsAudit($request, 'appointment_responded', $assignment->id, ['status' => $data['response'], 'note' => $data['note'] ?? null]);
        app(AuditService::class)->record($request,'external_examiner.appointment.responded','external_examiner_assignments',$assignment->fresh(),['status'=>'invited'],['status'=>$data['response'],'note'=>$data['note']??null,'proposed_date'=>$data['proposed_date']??null],'Examiner responded to appointment invitation.',$iid);
        return response()->json(['assignment'=>$assignment->fresh()->load('examiner'),'message'=>'Appointment response recorded.']);
    }
    public function updateClaim(Request $request,int $id)
    {
        $this->authorizeClaimManage($request); $iid=$this->institution($request); $assignment=ExternalExaminerAssignment::where('institution_id',$iid)->findOrFail($id);
        $data=$request->validate(['claim_status'=>['required',Rule::in(['verified','approved','paid','rejected'])],'invoice_reference'=>'nullable|string|max:100','payment_reference'=>'nullable|string|max:120','paid_at'=>'nullable|date']);
        abort_unless($assignment->status==='completed' && $assignment->claim_status!=='not_submitted',422,'Only submitted claims for completed assignments can be processed.');
        $next = [
            'submitted' => ['verified', 'rejected'],
            'verified' => ['approved', 'rejected'],
            'approved' => ['paid', 'rejected'],
        ];
        abort_unless(in_array($data['claim_status'], $next[$assignment->claim_status] ?? [], true), 422, 'This claim status transition is not permitted.');
        if($data['claim_status']==='approved') abort_if($assignment->created_by===$request->user()->id,422,'The creator cannot approve their own claim.');
        $assignment->update([...$data,'paid_at'=>$data['paid_at']??($data['claim_status']==='paid'?now()->toDateString():null),'approved_by'=>$data['claim_status']==='approved'?$request->user()->id:$assignment->approved_by]);
        $this->recordOperationsAudit($request, 'assignment_claim_'.$data['claim_status'], $assignment->id, ['claim_status' => $data['claim_status'], 'payment_reference' => $data['payment_reference'] ?? null]);
        return response()->json(['assignment'=>$assignment->fresh()->load('examiner'),'message'=>'Claim updated.']);
    }

    public function deactivateExaminer(Request $request, int $id)
    {
        $this->authorizeManage($request);
        $examiner = ExternalExaminer::where('institution_id', $this->institution($request))->findOrFail($id);
        $examiner->update(['is_active' => false]);
        return response()->json(['message' => 'Examiner deactivated.', 'examiner' => $examiner->fresh()]);
    }

    private function assertNoScheduleConflict(int $institutionId, int $examinerId, ?string $date, ?string $start, ?string $end, ?int $ignoreId = null): void
    {
        if (! $date) return;
        $query = ExternalExaminerAssignment::where('institution_id', $institutionId)
            ->where('examiner_id', $examinerId)
            ->whereDate('scheduled_date', $date)
            ->whereNotIn('status', ['cancelled']);
        if ($ignoreId) $query->where('id', '!=', $ignoreId);
        if ($start && $end) {
            $query->where(function ($q) use ($start, $end) {
                $q->whereNull('start_time')->orWhereNull('end_time')
                    ->orWhere(function ($overlap) use ($start, $end) {
                        $overlap->where('start_time', '<', $end)->where('end_time', '>', $start);
                    });
            });
        }
        abort_if($query->exists(), 422, 'This examiner already has an assignment overlapping the selected date and time.');
    }
}
