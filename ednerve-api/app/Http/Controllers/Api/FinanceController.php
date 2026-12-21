<?php

namespace App\Http\Controllers\Api;

use App\Events\DomainNotificationRequested;
use App\Http\Controllers\Concerns\RequiresAccountType;
use App\Http\Controllers\Controller;
use App\Models\FeeHead;
use App\Models\FeeStructure;
use App\Models\StudentFeeDue;
use App\Models\FeePayment;
use App\Services\AuditService;
use Illuminate\Http\Request;

class FinanceController extends Controller
{
    use RequiresAccountType;

    public function __construct(
        private readonly AuditService $audit
    ) {}

    /**
     * List fee heads for the institution.
     */
    public function heads(Request $request)
    {
        $heads = FeeHead::where('institution_id', $request->user()->institution_id)
            ->orderBy('name')
            ->get(['id', 'institution_id', 'code', 'name', 'description', 'status']);

        return response()->json([
            'fee_heads' => $heads,
        ]);
    }

    public function storeHead(Request $request)
    {
        $this->ensureInstitutionAdmin($request);
        $data = $request->validate(['code'=>['required','string','max:30','regex:/^[A-Za-z0-9_-]+$/'],'name'=>['required','string','max:150'],'description'=>['nullable','string'],'status'=>['sometimes','in:active,inactive']]);
        $data['institution_id'] = $request->user()->institution_id;
        $head = FeeHead::create($data);
        $this->audit->record($request, event:'finance.fee_head_created', module:'institution', subject:$head, newValues:$head->toArray(), institutionId:$data['institution_id']);
        return response()->json(['message'=>'Fee head created.','fee_head'=>$head], 201);
    }

    public function updateHead(Request $request, int $id)
    {
        $this->ensureInstitutionAdmin($request);
        $head = FeeHead::where('institution_id',$request->user()->institution_id)->findOrFail($id);
        $data = $request->validate(['code'=>['sometimes','required','string','max:30','regex:/^[A-Za-z0-9_-]+$/'],'name'=>['sometimes','required','string','max:150'],'description'=>['nullable','string'],'status'=>['sometimes','in:active,inactive']]);
        $before = $head->toArray(); $head->fill($data)->save();
        $this->audit->record($request, event:'finance.fee_head_updated', module:'institution', subject:$head, oldValues:$before, newValues:$head->fresh()->toArray(), institutionId:$head->institution_id);
        return response()->json(['message'=>'Fee head updated.','fee_head'=>$head->fresh()]);
    }

    public function updateStructure(Request $request, int $id)
    {
        $this->ensureInstitutionAdmin($request);
        $institutionId = $request->user()->institution_id;
        $structure = FeeStructure::where('institution_id',$institutionId)->findOrFail($id);
        $data = $request->validate(['programme_id'=>['sometimes','nullable','integer'],'academic_session_id'=>['sometimes','nullable','integer'],'fee_head_id'=>['sometimes','required','integer'],'amount'=>['sometimes','required','numeric','min:0'],'frequency'=>['sometimes','required','in:annual,semester,one_time'],'notes'=>['nullable','string'],'status'=>['sometimes','in:active,inactive']]);
        if (isset($data['programme_id']) && $data['programme_id']) \App\Models\Programme::where('institution_id',$institutionId)->findOrFail($data['programme_id']);
        if (isset($data['academic_session_id']) && $data['academic_session_id']) \App\Models\AcademicSession::where('institution_id',$institutionId)->findOrFail($data['academic_session_id']);
        if (isset($data['fee_head_id'])) FeeHead::where('institution_id',$institutionId)->findOrFail($data['fee_head_id']);
        $before=$structure->toArray(); $structure->fill($data)->save();
        $this->audit->record($request,event:'finance.structure_updated',module:'institution',subject:$structure,oldValues:$before,newValues:$structure->fresh()->toArray(),institutionId:$institutionId);
        return response()->json(['message'=>'Fee structure updated.','structure'=>$structure->fresh(['programme','academicSession','feeHead'])]);
    }

    public function destroyStructure(Request $request, int $id)
    {
        $this->ensureInstitutionAdmin($request);
        $institutionId = $request->user()->institution_id;
        $structure = FeeStructure::where('institution_id', $institutionId)->findOrFail($id);
        $before = $structure->toArray();
        $structure->delete();
        $this->audit->record(
            $request,
            event: 'finance.structure_deleted',
            module: 'institution',
            subject: null,
            oldValues: $before,
            newValues: ['id' => $id],
            institutionId: $institutionId,
        );
        return response()->json(['message' => 'Fee structure removed.']);
    }

    public function examFeeConfigurations(Request $request)
    {
        $rows = \App\Models\ExamFeeConfiguration::where('institution_id',$request->user()->institution_id)->with(['feeHead:id,code,name','programme:id,code,name','academicSession:id,code,name','examKind:id,code,label'])->orderBy('id')->get();
        return response()->json(['configurations'=>$rows]);
    }

    public function storeExamFeeConfiguration(Request $request)
    {
        $this->ensureInstitutionAdmin($request); $tenant=$request->user()->institution_id;
        $data=$request->validate(['fee_head_id'=>['required','integer'],'programme_id'=>['nullable','integer'],'academic_session_id'=>['nullable','integer'],'exam_kind_id'=>['nullable','integer'],'attempt_type'=>['required','in:regular,backlog,supplementary,revaluation'],'amount'=>['required','numeric','min:0'],'effective_from'=>['nullable','date'],'effective_until'=>['nullable','date','after_or_equal:effective_from'],'notes'=>['nullable','string']]);
        FeeHead::where('institution_id',$tenant)->findOrFail($data['fee_head_id']);
        foreach (['programme_id'=>\App\Models\Programme::class,'academic_session_id'=>\App\Models\AcademicSession::class,'exam_kind_id'=>\App\Models\ExamKind::class] as $key=>$model) if (!empty($data[$key])) $model::where('institution_id',$tenant)->findOrFail($data[$key]);
        $row=\App\Models\ExamFeeConfiguration::create($data+['institution_id'=>$tenant,'status'=>'active']);
        $this->audit->record($request,event:'finance.exam_fee_created',module:'institution',subject:$row,newValues:$row->toArray(),institutionId:$tenant);
        return response()->json(['message'=>'Examination fee configuration created.','configuration'=>$row->load(['feeHead','programme','academicSession','examKind'])],201);
    }

    public function updateExamFeeConfiguration(Request $request, int $id)
    {
        $this->ensureInstitutionAdmin($request); $tenant=$request->user()->institution_id;
        $row=\App\Models\ExamFeeConfiguration::where('institution_id',$tenant)->findOrFail($id);
        $data=$request->validate(['fee_head_id'=>['sometimes','required','integer'],'programme_id'=>['sometimes','nullable','integer'],'academic_session_id'=>['sometimes','nullable','integer'],'exam_kind_id'=>['sometimes','nullable','integer'],'attempt_type'=>['sometimes','in:regular,backlog,supplementary,revaluation'],'amount'=>['sometimes','numeric','min:0'],'status'=>['sometimes','in:active,inactive'],'effective_from'=>['nullable','date'],'effective_until'=>['nullable','date','after_or_equal:effective_from'],'notes'=>['nullable','string']]);
        if(isset($data['fee_head_id'])) FeeHead::where('institution_id',$tenant)->findOrFail($data['fee_head_id']);
        foreach (['programme_id'=>\App\Models\Programme::class,'academic_session_id'=>\App\Models\AcademicSession::class,'exam_kind_id'=>\App\Models\ExamKind::class] as $key=>$model) if (array_key_exists($key,$data) && $data[$key]) $model::where('institution_id',$tenant)->findOrFail($data[$key]);
        $before=$row->toArray(); $row->fill($data)->save();
        $this->audit->record($request,event:'finance.exam_fee_updated',module:'institution',subject:$row,oldValues:$before,newValues:$row->fresh()->toArray(),institutionId:$tenant);
        return response()->json(['message'=>'Examination fee configuration updated.','configuration'=>$row->fresh(['feeHead','programme','academicSession','examKind'])]);
    }

    public function concessionRules(Request $request)
    {
        return response()->json(['rules'=>\App\Models\FeeConcessionRule::where('institution_id',$request->user()->institution_id)->with(['feeHead:id,code,name','programme:id,code,name'])->orderBy('name')->get()]);
    }

    public function storeConcessionRule(Request $request)
    {
        $this->ensureInstitutionAdmin($request); $tenant=$request->user()->institution_id;
        $data=$request->validate(['code'=>['required','string','max:30'],'name'=>['required','string','max:150'],'calculation_type'=>['required','in:percentage,fixed'],'value'=>['required','numeric','gt:0'],'maximum_amount'=>['nullable','numeric','gt:0'],'fee_head_id'=>['nullable','integer'],'programme_id'=>['nullable','integer'],'eligibility_notes'=>['nullable','string']]);
        if(!empty($data['fee_head_id'])) FeeHead::where('institution_id',$tenant)->findOrFail($data['fee_head_id']);
        if(!empty($data['programme_id'])) \App\Models\Programme::where('institution_id',$tenant)->findOrFail($data['programme_id']);
        $rule=\App\Models\FeeConcessionRule::create($data+['institution_id'=>$tenant,'status'=>'active']);
        $this->audit->record($request,event:'finance.concession_rule_created',module:'institution',subject:$rule,newValues:$rule->toArray(),institutionId:$tenant);
        return response()->json(['message'=>'Concession rule created.','rule'=>$rule],201);
    }

    public function updateConcessionRule(Request $request, int $id)
    {
        $this->ensureInstitutionAdmin($request); $tenant=$request->user()->institution_id;
        $rule=\App\Models\FeeConcessionRule::where('institution_id',$tenant)->findOrFail($id);
        $data=$request->validate(['name'=>['sometimes','required','string','max:150'],'calculation_type'=>['sometimes','in:percentage,fixed'],'value'=>['sometimes','numeric','gt:0'],'maximum_amount'=>['nullable','numeric','gt:0'],'fee_head_id'=>['nullable','integer'],'programme_id'=>['nullable','integer'],'status'=>['sometimes','in:active,inactive'],'eligibility_notes'=>['nullable','string']]);
        if(array_key_exists('fee_head_id',$data)&&$data['fee_head_id']) FeeHead::where('institution_id',$tenant)->findOrFail($data['fee_head_id']);
        if(array_key_exists('programme_id',$data)&&$data['programme_id']) \App\Models\Programme::where('institution_id',$tenant)->findOrFail($data['programme_id']);
        $before=$rule->toArray(); $rule->fill($data)->save();
        $this->audit->record($request,event:'finance.concession_rule_updated',module:'institution',subject:$rule,oldValues:$before,newValues:$rule->fresh()->toArray(),institutionId:$tenant);
        return response()->json(['message'=>'Concession rule updated.','rule'=>$rule->fresh()]);
    }

    /**
     * List fee structures for the institution (with programme/session/head included).
     */
    public function structures(Request $request)
    {
        $institutionId = $request->user()->institution_id;

        $query = FeeStructure::where('institution_id', $institutionId)
            ->with(['programme:id,code,name', 'academicSession:id,code,name', 'feeHead:id,code,name'])
            ->orderBy('programme_id')
            ->orderBy('fee_head_id');

        if ($programmeId = $request->query('programme_id')) {
            $query->where('programme_id', (int) $programmeId);
        }
        if ($sessionId = $request->query('academic_session_id')) {
            $query->where('academic_session_id', (int) $sessionId);
        }

        return response()->json([
            'structures' => $query->get(),
        ]);
    }

    public function storeStructure(Request $request)
    {
        $this->ensureInstitutionAdmin($request);

        $institutionId = $request->user()->institution_id;

        $validated = $request->validate([
            'programme_id' => ['nullable', 'integer'],
            'academic_session_id' => ['nullable', 'integer'],
            'fee_head_id' => ['required', 'integer'],
            'amount' => ['required', 'numeric', 'min:0'],
            'frequency' => ['required', 'in:annual,semester,one_time'],
            'notes' => ['nullable', 'string'],
        ]);

        // Verify ownership of referenced rows
        if (!empty($validated['programme_id'])) {
            \App\Models\Programme::where('institution_id', $institutionId)
                ->findOrFail($validated['programme_id']);
        }
        if (!empty($validated['academic_session_id'])) {
            \App\Models\AcademicSession::where('institution_id', $institutionId)
                ->findOrFail($validated['academic_session_id']);
        }
        FeeHead::where('institution_id', $institutionId)->findOrFail($validated['fee_head_id']);

        $structure = FeeStructure::create([
            'institution_id' => $institutionId,
            'programme_id' => $validated['programme_id'] ?? null,
            'academic_session_id' => $validated['academic_session_id'] ?? null,
            'fee_head_id' => $validated['fee_head_id'],
            'amount' => $validated['amount'],
            'frequency' => $validated['frequency'],
            'notes' => $validated['notes'] ?? null,
            'status' => 'active',
        ]);

        $this->audit->record(
            $request,
            event: 'finance.structure_created',
            module: 'institution',
            subject: $structure->fresh(['programme', 'academicSession', 'feeHead']),
            newValues: $structure->toArray(),
            institutionId: $institutionId,
        );

        return response()->json([
            'message' => 'Fee structure created.',
            'structure' => $structure->fresh(['programme', 'academicSession', 'feeHead']),
        ], 201);
    }

    /**
     * Return the student's full ledger (dues + payments + summary).
     */
    public function ledger(Request $request, int $profileId)
    {
        $institutionId = $request->user()->institution_id;

        $profile = \App\Models\StudentProfile::where('institution_id', $institutionId)
            ->with('user:id,name,email')
            ->findOrFail($profileId);

        $dues = StudentFeeDue::where('institution_id', $institutionId)
            ->where('student_profile_id', $profileId)
            ->with(['feeHead:id,code,name', 'academicSession:id,code,name'])
            ->orderBy('due_date')
            ->get();

        $payments = FeePayment::where('institution_id', $institutionId)
            ->where('student_profile_id', $profileId)
            ->orderByDesc('paid_at')
            ->get();

        $chargeableDues = $dues->where('status', '!=', 'waived');
        $totalDue     = round((float) $chargeableDues->sum('amount'), 2);
        $totalPaid    = round((float) $chargeableDues->sum('paid_amount'), 2);
        $outstandingDues = $chargeableDues
            ->filter(fn (StudentFeeDue $due) => round((float) $due->amount - (float) $due->paid_amount, 2) > 0)
            ->values()
            ->map(function (StudentFeeDue $due) {
                $due->setAttribute('outstanding_balance', number_format(max(0, (float) $due->amount - (float) $due->paid_amount), 2, '.', ''));
                return $due;
            });
        $refunds = \App\Models\FeeRefund::where('institution_id', $institutionId)
            ->where('student_profile_id', $profileId)
            ->with(['payment:id,receipt_number', 'requester:id,name', 'approver:id,name', 'processor:id,name'])
            ->orderByDesc('created_at')->get();
        // Refunds are separate ledger transactions; the original receipt remains immutable.
        $totalRefunded = (float) $refunds->where('status', 'processed')->sum('amount');
        $netPaid = max(0, (float) $totalPaid - $totalRefunded);
        $balance = max(0, round((float) $totalDue - $netPaid, 2));

        return response()->json([
            'student' => $profile,
            'summary' => [
                'total_due' => (float) $totalDue,
                'gross_paid' => (float) $totalPaid,
                'total_refunded' => $totalRefunded,
                'total_paid' => $netPaid,
                'balance' => (float) $balance,
                'dues_count' => $outstandingDues->count(),
                'payments_count' => $payments->count(),
                'refunds_count' => $refunds->count(),
            ],
            'dues' => $dues,
            'outstanding_dues' => $outstandingDues,
            'payments' => $payments,
            'refunds' => $refunds,
        ]);
    }

    /**
     * Record a manual payment against a student's dues.
     * Allocates the amount to dues starting with the oldest pending/partial dues.
     */
    public function recordPayment(Request $request, int $profileId)
    {
        $this->ensureInstitutionAdmin($request);

        $institutionId = $request->user()->institution_id;

        $validated = $request->validate([
            'amount' => ['required', 'numeric', 'min:0.01'],
            'payment_method' => ['required', 'in:cash,cheque,demand_draft,upi,card,bank_transfer,other'],
            'reference' => ['nullable', 'string', 'max:100'],
            'paid_at' => ['nullable', 'date'],
            'remarks' => ['nullable', 'string'],
        ]);

        $profile = \App\Models\StudentProfile::where('institution_id', $institutionId)
            ->findOrFail($profileId);

        $amount = (float) $validated['amount'];

        $receiptNumber = $this->generateReceiptNumber($institutionId);

        $payment = \DB::transaction(function () use ($institutionId, $profileId, $validated, $amount, $receiptNumber, $request) {
            // Load outstanding dues (oldest first, but prefer whole unpaid blocks)
            $dues = StudentFeeDue::where('institution_id', $institutionId)
                ->where('student_profile_id', $profileId)
                ->whereIn('status', ['pending', 'partial'])
                ->orderBy('due_date')
                ->lockForUpdate()
                ->get();

            $remaining = $amount;
            foreach ($dues as $due) {
                if ($remaining <= 0) break;
                $balance = (float) $due->amount - (float) $due->paid_amount;
                $apply = min($balance, $remaining);
                $due->paid_amount = (float) $due->paid_amount + $apply;
                $due->status = $due->paid_amount >= $due->amount ? 'paid' : 'partial';
                $due->save();
                $remaining -= $apply;
            }

            $payment = FeePayment::create([
                'institution_id' => $institutionId,
                'student_profile_id' => $profileId,
                'receipt_number' => $receiptNumber,
                'amount' => $amount,
                'payment_method' => $validated['payment_method'],
                'reference' => $validated['reference'] ?? null,
                'paid_at' => $validated['paid_at'] ?? now(),
                'received_by' => $request->user()->id,
                'remarks' => $validated['remarks'] ?? null,
            ]);

            return $payment;
        });

        $this->audit->record(
            $request,
            event: 'finance.payment_received',
            module: 'institution',
            subject: $payment,
            newValues: $payment->toArray(),
            institutionId: $institutionId,
        );

        $profile->loadMissing('user');
        if ($profile->user) {
            DomainNotificationRequested::dispatch(
                templateKey: 'finance.payment_received',
                institutionId: (int) $institutionId,
                recipients: [$profile->user],
                variables: [
                    'amount' => 'INR ' . number_format($amount, 2),
                    'receipt_number' => $receiptNumber,
                ],
                options: [
                    'action_url' => '/institution/student/fees',
                    'action_label' => 'View receipts',
                    'dedupe_key' => "fee_payment_{$payment->id}",
                ],
            );
        }

        return response()->json([
            'message' => 'Payment recorded.',
            'payment' => $payment,
        ], 201);
    }

    /**
     * Record a batch manual payment against selected student dues.
     * Validates all selected dues are eligible (pending/partial), prevents
     * duplicate payment submissions, and updates all dues atomically.
     */
    public function recordBatchPayment(Request $request, int $profileId)
    {
        $this->ensureInstitutionAdmin($request);

        $institutionId = $request->user()->institution_id;
        $actorId = (int) $request->user()->id;

        $validated = $request->validate([
            'due_ids' => ['required', 'array', 'min:1'],
            'due_ids.*' => ['required', 'integer', 'distinct'],
            'payment_method' => ['required', 'in:cash,cheque,demand_draft,upi,card,bank_transfer,other'],
            'reference' => ['nullable', 'string', 'max:100'],
            'paid_at' => ['nullable', 'date'],
            'remarks' => ['nullable', 'string'],
        ]);

        $profile = \App\Models\StudentProfile::where('institution_id', $institutionId)
            ->findOrFail($profileId);

        $dueIds = array_unique(array_map('intval', $validated['due_ids']));

        $receiptNumber = $this->generateReceiptNumber($institutionId);
        $totalAmount = 0.0;

        $payment = \DB::transaction(function () use ($institutionId, $profileId, $validated, $dueIds, $receiptNumber, $request, $actorId, &$totalAmount) {
            // Lock and validate all selected dues are eligible
            $dues = StudentFeeDue::where('institution_id', $institutionId)
                ->where('student_profile_id', $profileId)
                ->whereIn('id', $dueIds)
                ->whereIn('status', ['pending', 'partial'])
                ->lockForUpdate()
                ->get();

            $foundIds = $dues->pluck('id')->all();
            $missingIds = array_diff($dueIds, $foundIds);
            if (!empty($missingIds)) {
                $missingList = implode(', ', $missingIds);
                abort(422, "The following dues are unavailable or already paid: {$missingList}. Refresh your fee statement and retry.");
            }

            // Prevent duplicate: check no payment order already references these exact dues
            $existingBatch = false;
            $orders = \DB::table('student_fee_payment_orders')
                ->where('institution_id', $institutionId)
                ->where('student_profile_id', $profileId)
                ->where('status', 'paid')
                ->get();
            foreach ($orders as $order) {
                $allocations = json_decode($order->due_allocations, true) ?: [];
                $allocatedIds = array_map(function ($a) { return (int) $a['due_id']; }, $allocations);
                if (count(array_intersect($allocatedIds, $dueIds)) === count($dueIds)) {
                    $existingBatch = true;
                    break;
                }
            }

            if ($existingBatch) {
                abort(409, 'A payment for these exact dues has already been recorded. Duplicate submission prevented.');
            }

            // Apply payment to each due
            foreach ($dues as $due) {
                $balance = (float) $due->amount - (float) $due->paid_amount;
                $due->paid_amount = (float) $due->paid_amount + $balance;
                $due->status = 'paid';
                $due->save();
                $totalAmount += $balance;
            }

            $payment = FeePayment::create([
                'institution_id' => $institutionId,
                'student_profile_id' => $profileId,
                'receipt_number' => $receiptNumber,
                'amount' => number_format($totalAmount, 2, '.', ''),
                'payment_method' => $validated['payment_method'],
                'reference' => $validated['reference'] ?? null,
                'paid_at' => $validated['paid_at'] ?? now(),
                'received_by' => $actorId,
                'remarks' => ($validated['remarks'] ?? '') . ' (Batch payment for ' . count($dues) . ' dues)',
            ]);

            return $payment;
        });

        $this->audit->record(
            $request,
            event: 'finance.batch_payment_received',
            module: 'institution',
            subject: $payment,
            newValues: [
                'payment_id' => $payment->id,
                'receipt_number' => $payment->receipt_number,
                'amount' => $payment->amount,
                'due_count' => count($dueIds),
                'due_ids' => $dueIds,
            ],
            institutionId: $institutionId,
        );

        $profile->loadMissing('user');
        if ($profile->user) {
            DomainNotificationRequested::dispatch(
                templateKey: 'finance.payment_received',
                institutionId: (int) $institutionId,
                recipients: [$profile->user],
                variables: [
                    'amount' => 'INR ' . number_format($totalAmount, 2),
                    'receipt_number' => $receiptNumber,
                ],
                options: [
                    'action_url' => '/institution/student/fees',
                    'action_label' => 'View receipts',
                    'dedupe_key' => "batch_fee_payment_{$payment->id}",
                ],
            );
        }

        return response()->json([
            'message' => 'Batch payment recorded for ' . count($dueIds) . ' dues.',
            'payment' => $payment,
            'dues_updated' => count($dueIds),
        ], 201);
    }

    /**
     * List recent receipts (institution admin only).
     */
    public function receipts(Request $request)
    {
        $this->ensureInstitutionAdmin($request);

        $institutionId = $request->user()->institution_id;

        $payments = FeePayment::where('institution_id', $institutionId)
            ->with(['studentProfile.user:id,name,email'])
            ->orderByDesc('paid_at')
            ->paginate((int) $request->query('per_page', 20) ?: 20)
            ->through(fn ($p) => $p);

        return response()->json($payments);
    }


    /** List refund requests for the current institution. */
    public function refunds(Request $request)
    {
        $user = $request->user();
        abort_unless(
            $user
                && $user->institution_id
                && (
                    $user->hasRole('institution_admin')
                    || $user->hasPermission('finance.view')
                    || $user->hasPermission('finance.record_payments')
                ),
            403,
            'You are not authorised to view refund requests.'
        );

        $query = \App\Models\FeeRefund::query()
            ->where('institution_id', $request->user()->institution_id)
            ->with(['payment:id,receipt_number,amount,payment_method,reference,paid_at', 'studentProfile.user:id,name,email', 'requester:id,name', 'approver:id,name', 'processor:id,name'])
            ->orderByDesc('created_at');
        if ($request->filled('status')) $query->where('status', (string) $request->input('status'));
        if ($request->filled('student_profile_id')) $query->where('student_profile_id', (int) $request->input('student_profile_id'));
        return response()->json($query->paginate(min(max((int) $request->query('per_page', 30), 1), 100)));
    }

    /** Approve a refund request; requester and approver must be different users. */
    public function approveRefund(Request $request, int $refundId)
    {
        $this->ensureInstitutionPermission($request, 'finance.record_payments');
        $tenant = (int) $request->user()->institution_id;
        $refund = \DB::transaction(function () use ($request, $refundId, $tenant) {
            $refund = \App\Models\FeeRefund::where('institution_id', $tenant)->lockForUpdate()->findOrFail($refundId);
            if ($refund->status !== 'pending_approval') abort(409, 'Only pending refund requests can be approved.');
            if ((int) $refund->requested_by === (int) $request->user()->id) abort(403, 'The requester cannot approve their own refund request.');
            $refund->update(['status' => 'approved', 'approved_by' => $request->user()->id, 'approved_at' => now()]);
            return $refund->fresh();
        });
        $this->audit->record($request, event: 'finance.refund.approved', module: 'institution', subject: $refund,
            newValues: $refund->toArray(), institutionId: $tenant);
        $this->notifyRefundStudent($refund, 'finance.refund_approved');
        return response()->json(['message' => 'Refund approved.', 'refund' => $refund]);
    }

    public function rejectRefund(Request $request, int $refundId)
    {
        $this->ensureInstitutionPermission($request, 'finance.record_payments');
        $data = $request->validate(['rejection_reason' => ['required', 'string', 'min:5', 'max:1500']]);
        $tenant = (int) $request->user()->institution_id;
        $refund = \DB::transaction(function () use ($request, $refundId, $tenant, $data) {
            $refund = \App\Models\FeeRefund::where('institution_id', $tenant)->lockForUpdate()->findOrFail($refundId);
            if ($refund->status !== 'pending_approval') abort(409, 'Only pending refund requests can be rejected.');
            if ((int) $refund->requested_by === (int) $request->user()->id) abort(403, 'The requester cannot reject their own refund request.');
            $refund->update(['status' => 'rejected', 'approved_by' => $request->user()->id, 'approved_at' => now(), 'rejection_reason' => $data['rejection_reason']]);
            return $refund->fresh();
        });
        $this->audit->record($request, event: 'finance.refund.rejected', module: 'institution', subject: $refund,
            newValues: $refund->toArray(), institutionId: $tenant);
        $this->notifyRefundStudent($refund, 'finance.refund_rejected');
        return response()->json(['message' => 'Refund request rejected.', 'refund' => $refund]);
    }

    /** Confirm and record a refund in one action. Original receipt is never modified. */
    public function processRefund(Request $request, int $refundId)
    {
        $this->ensureInstitutionPermission($request, 'finance.record_payments');
        $data = $request->validate([
            'refund_method' => ['required', 'in:online,bank_transfer,cheque,demand_draft,cash,upi,card,other'],
            'transaction_reference' => ['nullable', 'string', 'max:120'],
            'processed_at' => ['nullable', 'date'],
        ]);
        $tenant = (int) $request->user()->institution_id;
        $refund = \DB::transaction(function () use ($request, $refundId, $tenant, $data) {
            $refund = \App\Models\FeeRefund::where('institution_id', $tenant)->lockForUpdate()->findOrFail($refundId);
            // New workflow processes directly from pending_approval after the admin's confirmation.
            // Keep approved accepted for backward compatibility with requests created before this change.
            if (!in_array($refund->status, ['pending_approval', 'approved'], true)) {
                abort(409, 'This refund is no longer awaiting processing.');
            }
            $refund->update([
                'status' => 'processed', 'refund_method' => $data['refund_method'],
                'approved_by' => $refund->approved_by,
                'approved_at' => $refund->approved_at,
                'transaction_reference' => $data['transaction_reference'] ?? null,
                'processed_at' => $data['processed_at'] ?? now(), 'processed_by' => $request->user()->id,
            ]);
            return $refund->fresh();
        });
        $this->audit->record($request, event: 'finance.refund.processed', module: 'institution', subject: $refund,
            newValues: $refund->toArray(), institutionId: $tenant);
        $this->notifyRefundStudent($refund, 'finance.refund_processed');
        return response()->json(['message' => 'Refund processing recorded.', 'refund' => $refund]);
    }

    private function notifyRefundStudent(\App\Models\FeeRefund $refund, string $template): void
    {
        $profile = \App\Models\StudentProfile::with('user')->find($refund->student_profile_id);
        if ($profile?->user) {
            \App\Events\DomainNotificationRequested::dispatch(
                templateKey: $template, institutionId: (int) $refund->institution_id, recipients: [$profile->user],
                variables: ['refund_number' => $refund->refund_number, 'amount' => 'INR '.number_format((float) $refund->amount, 2), 'reason' => $refund->rejection_reason ?? $refund->reason],
                options: ['action_url' => '/institution/student/fees', 'action_label' => 'View fee statement', 'dedupe_key' => 'fee_refund_'.$refund->id.'_'.$refund->status],
            );
        }
    }

    private function ensureInstitutionPermission(Request $request, string $permission): void
    {
        $user = $request->user();
        abort_unless($user && $user->institution_id && ($user->hasPermission($permission) || $user->hasRole('institution_admin')), 403, 'You are not authorised to perform this finance action.');
    }

    private function generateReceiptNumber(int $institutionId): string
    {
        $institution = \App\Models\Institution::findOrFail($institutionId);
        $year = now()->year;
        $count = FeePayment::where('institution_id', $institutionId)
            ->whereYear('paid_at', $year)
            ->lockForUpdate()
            ->count() + 1;
        return strtoupper($institution->code) . '-' . $year . '-' . str_pad((string) $count, 6, '0', STR_PAD_LEFT);
    }
}
