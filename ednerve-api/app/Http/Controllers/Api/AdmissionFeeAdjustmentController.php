<?php

namespace App\Http\Controllers\Api;

use App\Events\DomainNotificationRequested;
use App\Http\Controllers\Controller;
use App\Models\AdmissionFeeAdjustment;
use App\Models\AuditLog;
use App\Models\Application;
use App\Models\Institution;
use App\Models\StudentFeeDue;
use App\Models\User;
use App\Services\AuditService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class AdmissionFeeAdjustmentController extends Controller
{
    /**
     * Create a fee adjustment proposal.
     *
     * Requires `admissions.payments.adjust` permission.
     * Proposals are pending approval; no financial state changes until approved.
     */
    public function store(Request $request, AuditService $audit)
    {
        $this->ensureInstitutionPermission($request, 'admissions.payments.adjust');

        $institutionId = (int) $request->user()->institution_id;
        $actorId = (int) $request->user()->id;

        $validated = $request->validate([
            'application_id' => ['nullable', 'integer', 'exists:applications,id'],
            'student_profile_id' => ['nullable', 'integer', 'exists:student_profiles,id'],
            'original_amount' => ['required', 'numeric', 'min:0'],
            'adjusted_amount' => ['required', 'numeric', 'min:0'],
            'revised_payable_amount' => ['required', 'numeric', 'min:0'],
            'reason' => ['required', 'string', 'max:1000'],
            'adjustment_type' => ['sometimes', 'string', 'in:lump_sum_settlement,partial_waiver,surcharge'],
        ]);

        $studentProfile = null;
        if (!empty($validated['student_profile_id'])) {
            $studentProfile = \App\Models\StudentProfile::query()
                ->where('institution_id', $institutionId)
                ->findOrFail($validated['student_profile_id']);
        }

        $applicationQuery = Application::query()->where('institution_id', $institutionId);
        $application = !empty($validated['application_id'])
            ? $applicationQuery->findOrFail($validated['application_id'])
            : ($studentProfile
                ? $applicationQuery->where('application_number', $studentProfile->application_number)->firstOrFail()
                : abort(422, 'Provide an application or student profile.'));

        if ($studentProfile && $studentProfile->application_number !== $application->application_number) {
            abort(422, 'The selected student does not match the application.');
        }

        // Verify the original assessed amount matches what's on record
        $recordedTotal = (float) ($application->first_year_fee_total ?? 0);
        if ((float) $validated['original_amount'] !== $recordedTotal && $recordedTotal > 0) {
            return response()->json([
                'message' => 'Original amount does not match the assessed first-year fee total of ₹' . number_format($recordedTotal, 2) . '.',
            ], 422);
        }

        // Prevent adjustments that would create negative balances
        $revisedPayable = (float) $validated['revised_payable_amount'];
        $alreadyPaid = $this->getAmountPaid($application->id, $institutionId);
        if ($revisedPayable < $alreadyPaid) {
            return response()->json([
                'message' => 'Revised payable amount (₹' . number_format($revisedPayable, 2) . ') cannot be less than amount already paid (₹' . number_format($alreadyPaid, 2) . ').',
            ], 422);
        }

        $adjustment = DB::transaction(function () use ($application, $institutionId, $actorId, $validated, $studentProfile, $revisedPayable, $request, $audit) {
            $adj = AdmissionFeeAdjustment::create([
                'institution_id' => $institutionId,
                'application_id' => $application->id,
                'student_profile_id' => $studentProfile?->id,
                'original_amount' => (float) $validated['original_amount'],
                'adjusted_amount' => (float) $validated['adjusted_amount'],
                'revised_payable_amount' => $revisedPayable,
                'reason' => $validated['reason'],
                'adjustment_type' => $validated['adjustment_type'] ?? 'lump_sum_settlement',
                'status' => 'pending',
                'proposed_by' => $actorId,
                'approval_reference' => (new AdmissionFeeAdjustment())->generateApprovalReference(),
            ]);

            $this->recordAudit($request, $audit, 'admission.fee_adjustment.proposed', $adj, null, [
                'application_id' => $application->id,
                'application_number' => $application->application_number,
                'original_amount' => $adj->original_amount,
                'adjusted_amount' => $adj->adjusted_amount,
                'revised_payable_amount' => $adj->revised_payable_amount,
                'adjustment_type' => $adj->adjustment_type,
                'reason' => $adj->reason,
            ]);

            return $adj;
        });

        DomainNotificationRequested::dispatch(
            templateKey: 'finance.fee_adjustment_requested',
            institutionId: $institutionId,
            permissionCode: 'admissions.payments.adjust.approve',
            variables: [
                'application_number' => (string) $application->application_number,
                'amount' => 'INR ' . number_format((float) $adjustment->revised_payable_amount, 2),
                'reason' => (string) $adjustment->reason,
            ],
            options: [
                'action_url' => '/institution/finance/student-ledger',
                'action_label' => 'Review fee adjustment',
                'dedupe_key' => "fee_adjustment_requested_{$adjustment->id}",
            ],
        );

        return response()->json([
            'message' => 'Fee adjustment proposal created. Awaiting approval.',
            'adjustment' => $adjustment->load(['proposer', 'application']),
        ], 201);
    }

    /**
     * List fee adjustments for the institution.
     */
    public function index(Request $request)
    {
        $this->ensureInstitutionPermission($request, 'admissions.payments.adjust');

        $institutionId = (int) $request->user()->institution_id;
        $query = AdmissionFeeAdjustment::query()
            ->where('institution_id', $institutionId)
            ->with(['proposer:id,name,email', 'approver:id,name,email', 'reverser:id,name,email', 'application:id,application_number,status'])
            ->orderByDesc('created_at');

        if ($request->filled('status')) {
            $query->where('status', $request->string('status')->toString());
        }
        if ($request->filled('q')) {
            $q = $request->string('q')->toString();
            $query->where(function ($sub) use ($q) {
                $sub->where('approval_reference', 'like', '%' . $q . '%')
                    ->orWhere('reason', 'like', '%' . $q . '%')
                    ->orWhereHas('application', fn ($app) => $app->where('application_number', 'like', '%' . $q . '%'));
            });
        }

        $perPage = min((int) $request->integer('per_page', 25), 100);
        $adjustments = $query->paginate($perPage);

        return response()->json([
            'data' => $adjustments->items(),
            'meta' => [
                'current_page' => $adjustments->currentPage(),
                'last_page' => $adjustments->lastPage(),
                'per_page' => $adjustments->perPage(),
                'total' => $adjustments->total(),
            ],
        ]);
    }

    /** Return the immutable, hash-chained audit history for one adjustment. */
    public function auditTrail(Request $request, int $id)
    {
        $this->ensureInstitutionPermission($request, 'admissions.payments.adjust');
        $institutionId = (int) $request->user()->institution_id;
        $adjustment = AdmissionFeeAdjustment::query()
            ->where('institution_id', $institutionId)
            ->findOrFail($id);

        $entries = AuditLog::query()
            ->where('institution_id', $institutionId)
            ->where('module', 'admissions')
            ->where('subject_type', 'AdmissionFeeAdjustment')
            ->where('subject_id', (string) $adjustment->id)
            ->with('actor:id,name,email')
            ->orderBy('created_at')
            ->orderBy('id')
            ->get(['id', 'institution_id', 'actor_user_id', 'event', 'module', 'subject_type', 'subject_id', 'description', 'old_values', 'new_values', 'request_id', 'prev_hash', 'entry_hash', 'created_at']);

        return response()->json(['data' => $entries]);
    }

    /**
     * Approve a pending fee adjustment.
     *
     * Requires `admissions.payments.adjust.approve` permission and privileged MFA.
     * On approval, the student's fee dues are revised to the new payable amount.
     */
    public function approve(Request $request, int $id, AuditService $audit)
    {
        $this->ensureInstitutionPermission($request, 'admissions.payments.adjust.approve');

        $institutionId = (int) $request->user()->institution_id;
        $actorId = (int) $request->user()->id;

        $adjustment = AdmissionFeeAdjustment::query()
            ->where('institution_id', $institutionId)
            ->findOrFail($id);

        abort_unless($adjustment->isPending(), 409, 'Only pending adjustments can be approved.');
        abort_if($adjustment->proposed_by === $actorId, 403, 'The proposer cannot approve their own adjustment. Separation of duties required.');

        $validated = $request->validate([
            'approval_reference' => ['sometimes', 'string', 'max:80'],
        ]);

        DB::transaction(function () use ($adjustment, $actorId, $validated, $institutionId, $request, $audit) {
            $oldValues = [
                'status' => $adjustment->status,
                'revised_payable_amount' => $adjustment->revised_payable_amount,
            ];

            $adjustment->update([
                'status' => 'approved',
                'approved_by' => $actorId,
                'approved_at' => now(),
                'approval_reference' => $validated['approval_reference'] ?? $adjustment->approval_reference,
            ]);

            // A lump-sum settlement is a payment arrangement, not a fee concession.
            // It must never reduce the assessed liability. Only an explicitly approved
            // waiver/concession (or surcharge) changes the fee due amounts.
            if (in_array($adjustment->adjustment_type, ['partial_waiver', 'surcharge'], true)) {
                $this->reviseStudentFeeDues($adjustment);
            }

            $this->recordAudit($request, $audit, 'admission.fee_adjustment.approved', $adjustment, $oldValues, [
                'application_id' => $adjustment->application_id,
                'application_number' => $adjustment->application->application_number,
                'original_amount' => $adjustment->original_amount,
                'adjusted_amount' => $adjustment->adjusted_amount,
                'revised_payable_amount' => $adjustment->revised_payable_amount,
                'reason' => $adjustment->reason,
                'approved_by' => $actorId,
            ]);
        });

        $adjustment->refresh(['proposer', 'approver', 'application']);

        $this->notifyAdjustmentDecision($adjustment, 'finance.fee_adjustment_approved', 'approved');

        return response()->json([
            'message' => !in_array($adjustment->adjustment_type, ['partial_waiver', 'surcharge'], true)
                ? 'Lump-sum payment arrangement approved. Original assessed dues remain unchanged.'
                : 'Fee adjustment approved. Student dues revised to ₹' . number_format((float) $adjustment->revised_payable_amount, 2) . '.',
            'adjustment' => $adjustment,
        ]);
    }

    /**
     * Reject a pending fee adjustment.
     *
     * Requires `admissions.payments.adjust.approve` permission.
     */
    public function reject(Request $request, int $id, AuditService $audit)
    {
        $this->ensureInstitutionPermission($request, 'admissions.payments.adjust.approve');

        $institutionId = (int) $request->user()->institution_id;
        $actorId = (int) $request->user()->id;

        $adjustment = AdmissionFeeAdjustment::query()
            ->where('institution_id', $institutionId)
            ->findOrFail($id);

        abort_unless($adjustment->isPending(), 409, 'Only pending adjustments can be rejected.');
        abort_if($adjustment->proposed_by === $actorId, 403, 'The proposer cannot reject their own adjustment.');

        $validated = $request->validate([
            'rejection_reason' => ['required', 'string', 'min:5', 'max:1000'],
        ]);

        $oldValues = ['status' => $adjustment->status];

        $adjustment->update([
            'status' => 'rejected',
            'rejection_reason' => $validated['rejection_reason'] ?? null,
        ]);

        $this->recordAudit($request, $audit, 'admission.fee_adjustment.rejected', $adjustment, $oldValues, [
            'application_id' => $adjustment->application_id,
            'application_number' => $adjustment->application->application_number,
            'original_amount' => $adjustment->original_amount,
            'adjusted_amount' => $adjustment->adjusted_amount,
            'revised_payable_amount' => $adjustment->revised_payable_amount,
            'reason' => $adjustment->reason,
            'rejected_by' => $actorId,
            'rejection_reason' => $validated['rejection_reason'] ?? null,
        ]);

        $adjustment->refresh(['studentProfile.user', 'proposer', 'application']);
        $this->notifyAdjustmentDecision($adjustment, 'finance.fee_adjustment_rejected', 'rejected');

        return response()->json([
            'message' => 'Fee adjustment rejected.',
            'adjustment' => $adjustment->fresh(['proposer', 'application']),
        ]);
    }

    /**
     * Reverse an approved fee adjustment.
     *
     * Requires `admissions.payments.adjust.approve` permission and privileged MFA.
     * Creates a reversal record; the original adjustment remains in history.
     */
    public function reverse(Request $request, int $id, AuditService $audit)
    {
        $this->ensureInstitutionPermission($request, 'admissions.payments.adjust.approve');

        $institutionId = (int) $request->user()->institution_id;
        $actorId = (int) $request->user()->id;

        $adjustment = AdmissionFeeAdjustment::query()
            ->where('institution_id', $institutionId)
            ->findOrFail($id);

        abort_unless($adjustment->isApproved(), 409, 'Only approved adjustments can be reversed.');
        abort_if($adjustment->isReversed(), 409, 'This adjustment has already been reversed.');
        abort_if($adjustment->approved_by === $actorId, 403, 'The approver cannot reverse their own adjustment. Separation of duties required.');

        $validated = $request->validate([
            'reversal_reason' => ['required', 'string', 'max:1000'],
        ]);

        $oldValues = [
            'status' => $adjustment->status,
            'revised_payable_amount' => $adjustment->revised_payable_amount,
        ];

        DB::transaction(function () use ($adjustment, $actorId, $validated, $request, $audit) {
            $adjustment->update([
                'status' => 'reversed',
                'reversed_by' => $actorId,
                'reversed_at' => now(),
                'reversal_reason' => $validated['reversal_reason'],
            ]);

            // Restore the original fee dues
            $this->restoreStudentFeeDues($adjustment);

            $this->recordAudit($request, $audit, 'admission.fee_adjustment.reversed', $adjustment, $oldValues, [
                'application_id' => $adjustment->application_id,
                'application_number' => $adjustment->application->application_number,
                'original_amount' => $adjustment->original_amount,
                'adjusted_amount' => $adjustment->adjusted_amount,
                'revised_payable_amount' => $adjustment->revised_payable_amount,
                'reason' => $adjustment->reason,
                'reversed_by' => $actorId,
                'reversal_reason' => $validated['reversal_reason'],
                'reversed_by' => $actorId,
            ]);
        });

        $adjustment->refresh(['proposer', 'approver', 'reverser', 'application']);

        return response()->json([
            'message' => 'Fee adjustment reversed. Original dues restored.',
            'adjustment' => $adjustment,
        ]);
    }

    /**
     * Revise student fee dues to the approved payable amount.
     */
    private function reviseStudentFeeDues(AdmissionFeeAdjustment $adjustment): void
    {
        $institutionId = (int) $adjustment->institution_id;
        $studentProfileId = (int) $adjustment->student_profile_id;

        if (!$studentProfileId) {
            $profile = \App\Models\StudentProfile::query()
                ->where('institution_id', $institutionId)
                ->where('application_number', $adjustment->application->application_number)
                ->first();

            if (!$profile) {
                return; // Dues will be created at enrolment using the approved payable amount.
            }

            $studentProfileId = (int) $profile->id;
            $adjustment->update(['student_profile_id' => $studentProfileId]);
        }

        $dues = StudentFeeDue::query()
            ->where('institution_id', $institutionId)
            ->where('student_profile_id', $studentProfileId)
            ->where('status', '!=', 'waived')
            ->lockForUpdate()
            ->get();

        if ($dues->isEmpty()) {
            return;
        }

        $alreadyPaid = (float) $dues->sum('paid_amount');
        $revisedPayable = (float) $adjustment->revised_payable_amount;
        abort_if($revisedPayable < $alreadyPaid, 422, 'Revised payable amount cannot be less than payments already received.');

        $originalTotal = (float) $dues->sum('amount');
        abort_if($originalTotal <= 0, 422, 'Cannot adjust zero-value fee dues.');

        $snapshot = [];
        $totalOutstanding = max(0, $originalTotal - $alreadyPaid);
        $remainingPayable = round($revisedPayable - $alreadyPaid, 2);
        $allocated = 0.0;

        foreach ($dues->values() as $index => $due) {
            $snapshot[(string) $due->id] = (string) $due->amount;
            $weight = max(0, (float) $due->amount - (float) $due->paid_amount);
            $share = $index === $dues->count() - 1
                ? round($remainingPayable - $allocated, 2)
                : ($totalOutstanding > 0 ? round($remainingPayable * ($weight / $totalOutstanding), 2) : 0.0);
            $newAmount = round((float) $due->paid_amount + max(0, $share), 2);
            $allocated += max(0, $share);

            $due->update([
                'amount' => number_format($newAmount, 2, '.', ''),
                'status' => (float) $due->paid_amount >= $newAmount
                    ? 'paid'
                    : ((float) $due->paid_amount > 0 ? 'partial' : 'pending'),
            ]);
        }

        $adjustment->update(['dues_snapshot' => $snapshot]);
    }

    private function restoreStudentFeeDues(AdmissionFeeAdjustment $adjustment): void
    {
        $snapshot = $adjustment->dues_snapshot ?? [];
        if (!$adjustment->student_profile_id || !is_array($snapshot) || $snapshot === []) {
            return;
        }

        $dues = StudentFeeDue::query()
            ->where('institution_id', (int) $adjustment->institution_id)
            ->where('student_profile_id', (int) $adjustment->student_profile_id)
            ->whereIn('id', array_map('intval', array_keys($snapshot)))
            ->lockForUpdate()
            ->get();

        foreach ($dues as $due) {
            $originalAmount = (float) ($snapshot[(string) $due->id] ?? $due->amount);
            abort_if($originalAmount < (float) $due->paid_amount, 409, 'Cannot reverse this adjustment because payments exceed the original due amount.');

            $due->update([
                'amount' => number_format($originalAmount, 2, '.', ''),
                'status' => (float) $due->paid_amount >= $originalAmount
                    ? 'paid'
                    : ((float) $due->paid_amount > 0 ? 'partial' : 'pending'),
            ]);
        }
    }

    private function getAmountPaid(int $applicationId, int $institutionId): float
    {
        $application = Application::where('institution_id', $institutionId)->find($applicationId);
        if (!$application) return 0.0;

        $profile = \App\Models\StudentProfile::where('institution_id', $institutionId)
            ->where('application_number', $application->application_number)
            ->first();

        if (!$profile) return 0.0;

        return (float) \App\Models\StudentFeeDue::query()
            ->where('institution_id', $institutionId)
            ->where('student_profile_id', $profile->id)
            ->sum('paid_amount');
    }

    private function recordAudit(Request $request, AuditService $audit, string $event, $adjustment, ?array $oldValues, array $newValues): void
    {
        try {
            $audit->record(
                $request,
                event: $event,
                module: 'admissions',
                subject: $adjustment,
                oldValues: $oldValues,
                newValues: $newValues,
                institutionId: (int) $adjustment->institution_id,
            );
        } catch (\Throwable $e) {
            report($e);
        }
    }

    private function notifyAdjustmentDecision(AdmissionFeeAdjustment $adjustment, string $templateKey, string $status): void
    {
        $adjustment->loadMissing(['studentProfile.user', 'proposer', 'application']);
        $recipients = collect([
            $adjustment->studentProfile?->user,
            $adjustment->proposer,
        ])->filter()->unique('id')->values()->all();

        if ($recipients === []) {
            return;
        }

        DomainNotificationRequested::dispatch(
            templateKey: $templateKey,
            institutionId: (int) $adjustment->institution_id,
            recipients: $recipients,
            variables: [
                'application_number' => (string) $adjustment->application?->application_number,
                'amount' => 'INR ' . number_format((float) $adjustment->revised_payable_amount, 2),
                'reason' => (string) ($status === 'rejected' ? ($adjustment->rejection_reason ?? $adjustment->reason) : $adjustment->reason),
                'approval_reference' => (string) ($adjustment->approval_reference ?? ''),
            ],
            options: [
                'action_url' => '/institution/student/fees',
                'action_label' => 'View fee adjustment',
                'dedupe_key' => "fee_adjustment_{$status}_{$adjustment->id}",
            ],
        );
    }

    private function ensureInstitutionPermission(Request $request, string $permission): void
    {
        $user = $request->user();
        abort_unless(
            $user && $user->isInstitutionUser()
                && ($user->hasRole('institution_admin') || $user->hasRole('admissions_officer')),
            403,
            'University Admin or Admission Officer access required.'
        );
        abort_unless($user->hasPermission($permission), 403, 'You do not have permission for this action.');
    }
}
