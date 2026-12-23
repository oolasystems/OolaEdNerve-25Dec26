<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ExternalExaminer;
use App\Models\ExternalExaminerAssignment;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class ExternalExaminerController extends Controller
{
    private function institution(Request $request): int { return (int) $request->user()->institution_id; }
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
        $assignments = ExternalExaminerAssignment::where('institution_id',$iid)->with('examiner:id,name,email,phone,examiner_type')->orderByDesc('scheduled_date')->orderByDesc('id')->limit(300)->get();
        return response()->json(compact('examiners','assignments'));
    }
    public function storeExaminer(Request $request)
    {
        $this->authorizeManage($request); $iid = $this->institution($request);
        $data = $request->validate(['examiner_type'=>['required',Rule::in(['internal','external'])],'name'=>'required|string|max:180','email'=>['required','email','max:190',Rule::unique('external_examiners')->where('institution_id',$iid)],'phone'=>'nullable|string|max:40','designation'=>'nullable|string|max:160','organisation'=>'nullable|string|max:180','department'=>'nullable|string|max:160','expertise'=>'nullable|string|max:5000','qualification'=>'nullable|string|max:255','city'=>'nullable|string|max:100','state'=>'nullable|string|max:100','country'=>'nullable|string|max:100','bank_details'=>'nullable|array','is_active'=>'sometimes|boolean','notes'=>'nullable|string|max:5000']);
        $examiner = ExternalExaminer::create([...$data,'institution_id'=>$iid]);
        return response()->json(['examiner'=>$examiner,'message'=>'Examiner created.'],201);
    }
    public function updateExaminer(Request $request, int $id)
    {
        $this->authorizeManage($request); $iid=$this->institution($request); $examiner=ExternalExaminer::where('institution_id',$iid)->findOrFail($id);
        $data=$request->validate(['examiner_type'=>['sometimes',Rule::in(['internal','external'])],'name'=>'sometimes|required|string|max:180','email'=>['sometimes','required','email','max:190',Rule::unique('external_examiners')->where('institution_id',$iid)->ignore($examiner->id)],'phone'=>'nullable|string|max:40','designation'=>'nullable|string|max:160','organisation'=>'nullable|string|max:180','department'=>'nullable|string|max:160','expertise'=>'nullable|string|max:5000','qualification'=>'nullable|string|max:255','city'=>'nullable|string|max:100','state'=>'nullable|string|max:100','country'=>'nullable|string|max:100','bank_details'=>'nullable|array','is_active'=>'sometimes|boolean','notes'=>'nullable|string|max:5000']);
        $examiner->update($data); return response()->json(['examiner'=>$examiner->fresh(),'message'=>'Examiner updated.']);
    }
    public function storeAssignment(Request $request)
    {
        $this->authorizeManage($request); $iid=$this->institution($request);
        $data=$request->validate(['examiner_id'=>['required','integer',Rule::exists('external_examiners','id')->where('institution_id',$iid)->where('is_active',true)],'exam_id'=>['nullable','integer',Rule::exists('exams','id')->where('institution_id',$iid)],'assessment_type'=>['required',Rule::in(['practical','project','viva','dissertation','other'])],'title'=>'required|string|max:180','programme'=>'nullable|string|max:180','department'=>'nullable|string|max:160','scheduled_date'=>'nullable|date','start_time'=>'nullable|date_format:H:i','end_time'=>'nullable|date_format:H:i|after:start_time','venue'=>'nullable|string|max:180','candidate_count'=>'nullable|integer|min:0|max:10000','honorarium'=>'nullable|numeric|min:0|max:9999999999','ta_amount'=>'nullable|numeric|min:0|max:9999999999','da_amount'=>'nullable|numeric|min:0|max:9999999999','other_expenses'=>'nullable|numeric|min:0|max:9999999999','remarks'=>'nullable|string|max:5000']);
        $this->assertNoScheduleConflict($iid, (int) $data['examiner_id'], $data['scheduled_date'] ?? null, $data['start_time'] ?? null, $data['end_time'] ?? null);
        $assignment=ExternalExaminerAssignment::create([...$data,'institution_id'=>$iid,'created_by'=>$request->user()->id]);
        return response()->json(['assignment'=>$assignment->load('examiner'),'message'=>'Examiner assignment created.'],201);
    }
    public function updateAssignment(Request $request,int $id)
    {
        $this->authorizeManage($request); $iid=$this->institution($request); $assignment=ExternalExaminerAssignment::where('institution_id',$iid)->findOrFail($id);
        $data=$request->validate(['scheduled_date'=>'nullable|date','start_time'=>'nullable|date_format:H:i','end_time'=>'nullable|date_format:H:i|after:start_time','venue'=>'nullable|string|max:180','candidate_count'=>'sometimes|integer|min:0|max:10000','honorarium'=>'sometimes|numeric|min:0','ta_amount'=>'sometimes|numeric|min:0','da_amount'=>'sometimes|numeric|min:0','other_expenses'=>'sometimes|numeric|min:0','remarks'=>'nullable|string|max:5000']);
        $this->assertNoScheduleConflict($iid, (int) $assignment->examiner_id, $data['scheduled_date'] ?? $assignment->scheduled_date?->format('Y-m-d'), $data['start_time'] ?? $assignment->start_time, $data['end_time'] ?? $assignment->end_time, $assignment->id);
        $assignment->update($data); return response()->json(['assignment'=>$assignment->fresh()->load('examiner'),'message'=>'Assignment updated.']);
    }
    public function transition(Request $request,int $id,string $action)
    {
        $this->authorizeManage($request); $iid=$this->institution($request); $assignment=ExternalExaminerAssignment::where('institution_id',$iid)->findOrFail($id);
        $allowed=['invite'=>['draft','declined'],'approve'=>['accepted'],'complete'=>['approved'],'cancel'=>['draft','invited','accepted','approved'],'submit-claim'=>['completed']];
        abort_unless(isset($allowed[$action]) && in_array($assignment->status,$allowed[$action],true),422,'This workflow transition is not permitted.');
        DB::transaction(function() use($assignment,$action,$request) {
            if($action==='invite'){ $assignment->status='invited'; $assignment->invited_at=now(); }
            if($action==='approve'){ abort_if($assignment->created_by===$request->user()->id,422,'The creator cannot approve their own assignment.'); $assignment->status='approved'; $assignment->approved_by=$request->user()->id; }
            if($action==='complete') $assignment->status='completed';
            if($action==='cancel') $assignment->status='cancelled';
            if($action==='submit-claim'){ $assignment->claim_status='submitted'; $assignment->claim_submitted_at=now()->toDateString(); }
            $assignment->save();
        });
        return response()->json(['assignment'=>$assignment->fresh()->load('examiner'),'message'=>'Workflow updated.']);
    }
    public function respond(Request $request,int $id)
    {
        $iid=$this->institution($request); $data=$request->validate(['response'=>['required',Rule::in(['accepted','declined'])],'note'=>'nullable|string|max:2000']);
        $assignment=ExternalExaminerAssignment::where('institution_id',$iid)->whereHas('examiner',fn($q)=>$q->where('email',$request->user()->email))->findOrFail($id);
        abort_unless($assignment->status==='invited',422,'This invitation is no longer awaiting a response.');
        $assignment->update(['status'=>$data['response'],'responded_at'=>now(),'response_note'=>$data['note']??null]);
        return response()->json(['assignment'=>$assignment->fresh(),'message'=>'Invitation response recorded.']);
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
