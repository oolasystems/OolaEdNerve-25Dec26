<?php

namespace App\Console\Commands;

use App\Models\AdmissionFeeAdjustment;
use App\Models\StudentFeeDue;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class RestoreLegacyLumpSumFeeDues extends Command
{
    protected $signature = 'finance:restore-settlement-dues
        {adjustmentId? : Approved legacy settlement adjustment ID}
        {--all : Process all eligible legacy settlement adjustments}
        {--institution= : Restrict --all to one institution ID}
        {--apply : Apply the restoration; without this option the command is a dry run}';

    protected $description = 'Restore original fee-head assessments incorrectly reduced by legacy lump-sum settlement approvals';

    public function handle(): int
    {
        $id = $this->argument('adjustmentId');
        if (!$id && !$this->option('all')) {
            $this->error('Provide an adjustment ID or use --all. No changes made.');
            return self::FAILURE;
        }

        $query = AdmissionFeeAdjustment::query()
            ->where('status', 'approved')
            ->whereNotNull('dues_snapshot');

        if ($id) {
            $query->whereKey((int) $id);
        } elseif ($this->option('institution')) {
            $query->where('institution_id', (int) $this->option('institution'));
        }

        $adjustments = $query->orderBy('institution_id')->orderBy('student_profile_id')->orderBy('id')->get();

        if ($adjustments->isEmpty()) {
            $this->error('No matching approved adjustment records were found. No changes made.');
            return self::FAILURE;
        }

        $eligible = [];
        $seenProfiles = [];
        foreach ($adjustments as $adjustment) {
            $snapshot = $adjustment->dues_snapshot;
            $legacyCategory = in_array($adjustment->adjustment_type, ['admission_fee', 'tuition_fee', 'other_fee'], true);
            $settlementLanguage = preg_match('/pay|settle|balance|instal+ment|install+ment/i', (string) $adjustment->reason) === 1;
            $isSettlement = $adjustment->adjustment_type === 'lump_sum_settlement' || ($legacyCategory && $settlementLanguage);

            if (!$isSettlement || !is_array($snapshot) || $snapshot === [] || !$adjustment->student_profile_id) {
                if ($id) {
                    $this->error("Adjustment #{$adjustment->id} is not an eligible legacy settlement with a valid snapshot.");
                    return self::FAILURE;
                }
                continue;
            }

            $profileKey = $adjustment->institution_id . ':' . $adjustment->student_profile_id;
            if (isset($seenProfiles[$profileKey])) {
                $this->error("Multiple eligible adjustments exist for institution/profile {$profileKey}. Process one adjustment ID at a time to avoid applying an ambiguous historical snapshot.");
                return self::FAILURE;
            }
            $seenProfiles[$profileKey] = true;

            $dueIds = array_map('intval', array_keys($snapshot));
            if (!$dueIds || count($dueIds) !== count(array_unique($dueIds))) {
                $this->error("Adjustment #{$adjustment->id} has invalid fee-due identifiers in its snapshot.");
                return self::FAILURE;
            }

            $dues = StudentFeeDue::query()
                ->where('institution_id', $adjustment->institution_id)
                ->where('student_profile_id', $adjustment->student_profile_id)
                ->whereIn('id', $dueIds)
                ->with('feeHead:id,name')
                ->orderBy('id')
                ->get();

            if ($dues->count() !== count($snapshot)) {
                $this->error("Adjustment #{$adjustment->id}: snapshot does not match the student's current fee rows. No changes made.");
                return self::FAILURE;
            }

            $snapshotTotal = round(array_sum(array_map(fn ($value) => (float) $value, $snapshot)), 2);
            if (abs($snapshotTotal - round((float) $adjustment->original_amount, 2)) > 0.01) {
                $this->error("Adjustment #{$adjustment->id}: snapshot total ₹" . number_format($snapshotTotal, 2) . " does not match original assessment ₹" . number_format((float) $adjustment->original_amount, 2) . '.');
                return self::FAILURE;
            }

            $rows = [];
            $paidTotal = 0.0;
            $outstandingTotal = 0.0;
            foreach ($dues as $due) {
                $original = round((float) ($snapshot[(string) $due->id] ?? -1), 2);
                $paid = round((float) $due->paid_amount, 2);
                if ($original < 0 || $original + 0.001 < $paid) {
                    $this->error("Adjustment #{$adjustment->id}: fee due #{$due->id} has an invalid snapshot or payments exceeding the original assessment.");
                    return self::FAILURE;
                }
                $balance = max(0, round($original - $paid, 2));
                $paidTotal += $paid;
                $outstandingTotal += $balance;
                $rows[] = [
                    $due->id,
                    $due->feeHead?->name ?? $due->fee_head_id,
                    number_format((float) $due->amount, 2),
                    number_format($paid, 2),
                    number_format($original, 2),
                    number_format($balance, 2),
                ];
            }

            $eligible[] = [
                'adjustment' => $adjustment,
                'dues' => $dues,
                'rows' => $rows,
                'snapshot_total' => $snapshotTotal,
                'paid_total' => round($paidTotal, 2),
                'outstanding_total' => round($outstandingTotal, 2),
            ];
        }

        if (!$eligible) {
            $this->error('No eligible legacy lump-sum settlement adjustments were found. No changes made.');
            return self::FAILURE;
        }

        foreach ($eligible as $entry) {
            $adjustment = $entry['adjustment'];
            $this->newLine();
            $this->info("Adjustment #{$adjustment->id} · Institution {$adjustment->institution_id} · Student profile {$adjustment->student_profile_id}");
            $this->table(
                ['Due ID', 'Fee head', 'Current assessed', 'Paid', 'Original assessed', 'Outstanding'],
                $entry['rows']
            );
            $this->line(
                'Original assessed: ₹' . number_format($entry['snapshot_total'], 2)
                . ' | Paid: ₹' . number_format($entry['paid_total'], 2)
                . ' | Outstanding: ₹' . number_format($entry['outstanding_total'], 2)
            );
        }

        if (!$this->option('apply')) {
            $this->warn('Dry run only. Review every fee-head row, then rerun with --apply to restore the original assessments.');
            return self::SUCCESS;
        }

        DB::transaction(function () use ($eligible) {
            foreach ($eligible as $entry) {
                $adjustment = $entry['adjustment'];
                $snapshot = $adjustment->dues_snapshot;
                $dueIds = $entry['dues']->pluck('id')->all();

                $locked = StudentFeeDue::query()
                    ->where('institution_id', $adjustment->institution_id)
                    ->where('student_profile_id', $adjustment->student_profile_id)
                    ->whereIn('id', $dueIds)
                    ->lockForUpdate()
                    ->get();

                if ($locked->count() !== count($dueIds)) {
                    throw new \RuntimeException("Fee rows changed while restoring adjustment #{$adjustment->id}.");
                }

                foreach ($locked as $due) {
                    $original = round((float) ($snapshot[(string) $due->id] ?? -1), 2);
                    $paid = round((float) $due->paid_amount, 2);
                    if ($original < 0 || $original + 0.001 < $paid) {
                        throw new \RuntimeException("Cannot restore fee due #{$due->id}: payment exceeds original assessment.");
                    }

                    $due->amount = number_format($original, 2, '.', '');
                    $due->status = $paid >= $original
                        ? 'paid'
                        : ($paid > 0 ? 'partial' : 'pending');
                    $due->save();
                }
            }
        });

        $this->info('Original fee-head assessments restored. Payments, receipts, adjustment history and snapshots were preserved.');
        return self::SUCCESS;
    }
}
