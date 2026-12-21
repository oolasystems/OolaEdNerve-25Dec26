<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Concerns\RequiresAccountType;
use App\Http\Controllers\Controller;
use App\Models\FinanceAccount;
use App\Models\FinancialPeriod;
use App\Models\JournalEntry;
use App\Models\FinanceBudget;
use App\Models\FinanceBudgetLine;
use App\Services\AuditService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class FinanceAccountingController extends Controller
{
    use RequiresAccountType;

    public function __construct(private readonly AuditService $audit) {}

    private function tenant(Request $request): int
    {
        $user = $request->user();
        abort_unless($user && $user->institution_id, 403, 'Institution account required.');
        return (int) $user->institution_id;
    }

    private function authorizeFinance(Request $request, string $permission): void
    {
        $user = $request->user();
        abort_unless(
            $user && $user->institution_id &&
            ($user->hasRole('institution_admin') || $user->hasPermission($permission)),
            403,
            'You are not authorised to perform this finance action.'
        );
    }

    private function normalBalance(string $type): string
    {
        return in_array($type, ['asset', 'expense'], true) ? 'debit' : 'credit';
    }

    public function accounts(Request $request)
    {
        $this->authorizeFinance($request, 'finance.accounting.view');
        $rows = FinanceAccount::where('institution_id', $this->tenant($request))
            ->with('parent:id,code,name')
            ->orderBy('code')->get();
        return response()->json(['accounts' => $rows]);
    }

    public function storeAccount(Request $request)
    {
        $this->authorizeFinance($request, 'finance.accounting.manage');
        $tenant = $this->tenant($request);
        $data = $request->validate([
            'parent_id' => ['nullable', 'integer'],
            'code' => ['required', 'string', 'max:30', 'regex:/^[A-Za-z0-9._-]+$/', Rule::unique('finance_accounts')->where('institution_id', $tenant)],
            'name' => ['required', 'string', 'max:160'],
            'account_type' => ['required', Rule::in(['asset', 'liability', 'equity', 'income', 'expense'])],
            'is_control_account' => ['sometimes', 'boolean'],
        ]);
        if (!empty($data['parent_id'])) {
            $parent = FinanceAccount::where('institution_id', $tenant)->findOrFail($data['parent_id']);
            abort_unless($parent->account_type === $data['account_type'], 422, 'Parent and child accounts must use the same account type.');
        }
        $account = FinanceAccount::create($data + [
            'institution_id' => $tenant,
            'normal_balance' => $this->normalBalance($data['account_type']),
            'status' => 'active',
        ]);
        $this->audit->record($request, event: 'finance.account_created', module: 'institution', subject: $account, newValues: $account->toArray(), institutionId: $tenant);
        return response()->json(['message' => 'Account created.', 'account' => $account->load('parent:id,code,name')], 201);
    }

    public function updateAccount(Request $request, int $id)
    {
        $this->authorizeFinance($request, 'finance.accounting.manage');
        $tenant = $this->tenant($request);
        $account = FinanceAccount::where('institution_id', $tenant)->findOrFail($id);
        abort_if($account->is_control_account, 422, 'Control accounts cannot be edited here.');
        $data = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:160'],
            'account_type' => ['sometimes', Rule::in(['asset', 'liability', 'equity', 'income', 'expense'])],
            'status' => ['sometimes', Rule::in(['active', 'inactive'])],
        ]);
        if ($account->children()->exists() && isset($data['account_type']) && $data['account_type'] !== $account->account_type) {
            abort(422, 'An account with child accounts cannot change its account type.');
        }
        if (isset($data['account_type']) && $data['account_type'] !== $account->account_type) {
            $hasJournalHistory = DB::table('journal_entry_lines')->where('finance_account_id', $account->id)->exists();
            abort_if($hasJournalHistory, 422, 'An account used in journal entries cannot change its account type.');
        }
        $before = $account->toArray();
        $account->fill($data);
        if (isset($data['account_type'])) $account->normal_balance = $this->normalBalance($data['account_type']);
        $account->save();
        $this->audit->record($request, event: 'finance.account_updated', module: 'institution', subject: $account, oldValues: $before, newValues: $account->fresh()->toArray(), institutionId: $tenant);
        return response()->json(['message' => 'Account updated.', 'account' => $account->fresh('parent:id,code,name')]);
    }

    public function periods(Request $request)
    {
        $this->authorizeFinance($request, 'finance.accounting.view');
        return response()->json(['periods' => FinancialPeriod::where('institution_id', $this->tenant($request))->orderByDesc('starts_on')->get()]);
    }

    public function storePeriod(Request $request)
    {
        $this->authorizeFinance($request, 'finance.accounting.manage');
        $tenant = $this->tenant($request);
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100', Rule::unique('financial_periods')->where('institution_id', $tenant)],
            'starts_on' => ['required', 'date'],
            'ends_on' => ['required', 'date', 'after_or_equal:starts_on'],
        ]);
        $overlap = FinancialPeriod::where('institution_id', $tenant)
            ->whereDate('starts_on', '<=', $data['ends_on'])
            ->whereDate('ends_on', '>=', $data['starts_on'])->exists();
        abort_if($overlap, 422, 'Financial period overlaps an existing period.');
        $period = FinancialPeriod::create($data + ['institution_id' => $tenant, 'status' => 'open']);
        $this->audit->record($request, event: 'finance.period_created', module: 'institution', subject: $period, newValues: $period->toArray(), institutionId: $tenant);
        return response()->json(['message' => 'Financial period created.', 'period' => $period], 201);
    }

    public function closePeriod(Request $request, int $id)
    {
        $this->authorizeFinance($request, 'finance.accounting.manage');
        $tenant = $this->tenant($request);
        $period = FinancialPeriod::where('institution_id', $tenant)->findOrFail($id);
        abort_if($period->status === 'closed', 422, 'Financial period is already closed.');
        $drafts = JournalEntry::where('institution_id', $tenant)->where('financial_period_id', $period->id)->where('status', 'draft')->count();
        abort_if($drafts > 0, 422, 'Post or remove all draft journal entries before closing this period.');
        $before = $period->toArray();
        $period->update(['status' => 'closed', 'closed_by' => $request->user()->id, 'closed_at' => now()]);
        $this->audit->record($request, event: 'finance.period_closed', module: 'institution', subject: $period, oldValues: $before, newValues: $period->fresh()->toArray(), institutionId: $tenant);
        return response()->json(['message' => 'Financial period closed.', 'period' => $period->fresh()]);
    }

    public function journals(Request $request)
    {
        $this->authorizeFinance($request, 'finance.accounting.view');
        $query = JournalEntry::where('institution_id', $this->tenant($request))->with(['period:id,name', 'lines.account:id,code,name,account_type']);
        if ($request->filled('financial_period_id')) $query->where('financial_period_id', (int) $request->query('financial_period_id'));
        if ($request->filled('status')) $query->where('status', $request->query('status'));
        return response()->json(['journal_entries' => $query->orderByDesc('entry_date')->orderByDesc('id')->limit(250)->get()]);
    }

    public function storeJournal(Request $request)
    {
        $this->authorizeFinance($request, 'finance.accounting.manage');
        $tenant = $this->tenant($request);
        $data = $request->validate([
            'financial_period_id' => ['required', 'integer'],
            'entry_date' => ['required', 'date'],
            'description' => ['required', 'string', 'max:500'],
            'lines' => ['required', 'array', 'min:2'],
            'lines.*.finance_account_id' => ['required', 'integer'],
            'lines.*.description' => ['nullable', 'string', 'max:255'],
            'lines.*.debit' => ['required', 'numeric', 'min:0'],
            'lines.*.credit' => ['required', 'numeric', 'min:0'],
        ]);
        $period = FinancialPeriod::where('institution_id', $tenant)->findOrFail($data['financial_period_id']);
        abort_unless($period->status === 'open' && $data['entry_date'] >= $period->starts_on->format('Y-m-d') && $data['entry_date'] <= $period->ends_on->format('Y-m-d'), 422, 'Entry date must fall within an open financial period.');
        $accountIds = collect($data['lines'])->pluck('finance_account_id')->unique();
        $accounts = FinanceAccount::where('institution_id', $tenant)->where('status', 'active')->whereIn('id', $accountIds)->pluck('id');
        abort_unless($accounts->count() === $accountIds->count(), 422, 'One or more accounts are invalid for this institution.');
        $debit = collect($data['lines'])->sum(fn ($line) => (float) $line['debit']);
        $credit = collect($data['lines'])->sum(fn ($line) => (float) $line['credit']);
        abort_if(abs($debit - $credit) > 0.009, 422, 'Journal entry debits and credits must balance.');
        abort_if($debit <= 0 || collect($data['lines'])->contains(fn ($line) => ((float) $line['debit'] > 0) === ((float) $line['credit'] > 0)), 422, 'Each journal line must contain either a debit or a credit amount.');
        $entry = DB::transaction(function () use ($data, $tenant, $request, $period) {
            $period = FinancialPeriod::where('institution_id', $tenant)->lockForUpdate()->findOrFail($period->id);
            abort_unless($period->status === 'open', 422, 'Financial period is closed.');
            $sequence = JournalEntry::where('institution_id', $tenant)->lockForUpdate()->count() + 1;
            $entry = JournalEntry::create([
                'institution_id' => $tenant,
                'financial_period_id' => $period->id,
                'entry_number' => 'JE-' . now()->format('Y') . '-' . str_pad((string) $sequence, 6, '0', STR_PAD_LEFT),
                'entry_date' => $data['entry_date'],
                'description' => $data['description'],
                'status' => 'draft',
                'created_by' => $request->user()->id,
            ]);
            foreach ($data['lines'] as $index => $line) {
                $entry->lines()->create([
                    'finance_account_id' => $line['finance_account_id'],
                    'line_number' => $index + 1,
                    'description' => $line['description'] ?? null,
                    'debit' => $line['debit'],
                    'credit' => $line['credit'],
                ]);
            }
            return $entry;
        });
        $this->audit->record($request, event: 'finance.journal_created', module: 'institution', subject: $entry, newValues: $entry->load('lines')->toArray(), institutionId: $tenant);
        return response()->json(['message' => 'Draft journal entry created.', 'journal_entry' => $entry->load('period:id,name', 'lines.account:id,code,name')], 201);
    }

    public function postJournal(Request $request, int $id)
    {
        $this->authorizeFinance($request, 'finance.accounting.post');
        $tenant = $this->tenant($request);
        $entry = DB::transaction(function () use ($tenant, $id, $request) {
            $entry = JournalEntry::where('institution_id', $tenant)->lockForUpdate()->findOrFail($id);
            abort_unless($entry->status === 'draft', 422, 'Only draft journal entries can be posted.');
            $period = FinancialPeriod::where('institution_id', $tenant)->findOrFail($entry->financial_period_id);
            abort_unless($period->status === 'open', 422, 'Financial period is closed.');
            abort_unless(
                $entry->entry_date->format('Y-m-d') >= $period->starts_on->format('Y-m-d') &&
                $entry->entry_date->format('Y-m-d') <= $period->ends_on->format('Y-m-d'),
                422,
                'Journal entry date is outside the financial period.'
            );
            $activeAccountCount = FinanceAccount::where('institution_id', $tenant)
                ->where('status', 'active')
                ->whereIn('id', $entry->lines()->pluck('finance_account_id'))
                ->count();
            abort_unless($activeAccountCount === $entry->lines()->count(), 422, 'One or more journal accounts are inactive.');
            $totals = $entry->lines()->selectRaw('COALESCE(SUM(debit),0) as debit_total, COALESCE(SUM(credit),0) as credit_total')->first();
            abort_if((float) $totals->debit_total <= 0 || abs((float) $totals->debit_total - (float) $totals->credit_total) > 0.009, 422, 'Journal entry is not balanced and cannot be posted.');
            $entry->update(['status' => 'posted', 'posted_by' => $request->user()->id, 'posted_at' => now()]);
            return $entry->fresh(['lines.account', 'period']);
        });
        $this->audit->record($request, event: 'finance.journal_posted', module: 'institution', subject: $entry, newValues: $entry->toArray(), institutionId: $tenant);
        return response()->json(['message' => 'Journal entry posted.', 'journal_entry' => $entry]);
    }

    public function trialBalance(Request $request)
    {
        $this->authorizeFinance($request, 'finance.accounting.view');
        $tenant = $this->tenant($request);
        $request->validate(['financial_period_id' => ['required', 'integer']]);
        $period = FinancialPeriod::where('institution_id', $tenant)->findOrFail((int) $request->query('financial_period_id'));
        $rows = FinanceAccount::where('finance_accounts.institution_id', $tenant)->where('finance_accounts.status', 'active')
            ->leftJoin('journal_entries', function ($join) use ($tenant, $period) {
                $join->on('finance_accounts.institution_id', '=', 'journal_entries.institution_id')
                    ->where('journal_entries.institution_id', '=', $tenant)
                    ->where('journal_entries.financial_period_id', '=', $period->id)
                    ->where('journal_entries.status', '=', 'posted');
            })
            ->leftJoin('journal_entry_lines', function ($join) {
                $join->on('journal_entries.id', '=', 'journal_entry_lines.journal_entry_id')
                    ->on('finance_accounts.id', '=', 'journal_entry_lines.finance_account_id');
            })
            ->groupBy('finance_accounts.id', 'finance_accounts.code', 'finance_accounts.name', 'finance_accounts.account_type', 'finance_accounts.normal_balance')
            ->orderBy('finance_accounts.code')
            ->get([
                'finance_accounts.id', 'finance_accounts.code', 'finance_accounts.name',
                'finance_accounts.account_type', 'finance_accounts.normal_balance',
                DB::raw('COALESCE(SUM(journal_entry_lines.debit),0) as debit_total'),
                DB::raw('COALESCE(SUM(journal_entry_lines.credit),0) as credit_total'),
            ])->map(function ($row) {
                $row->balance = (float) $row->debit_total - (float) $row->credit_total;
                return $row;
            });
        return response()->json([
            'period' => $period,
            'accounts' => $rows,
            'totals' => ['debit' => round((float) $rows->sum('debit_total'), 2), 'credit' => round((float) $rows->sum('credit_total'), 2)],
        ]);
    }

    public function budgets(Request $request)
    {
        $this->authorizeFinance($request, 'finance.budgets.view');
        $query = FinanceBudget::where('institution_id', $this->tenant($request))->with(['period:id,name,starts_on,ends_on', 'lines.account:id,code,name,account_type']);
        if ($request->filled('financial_period_id')) $query->where('financial_period_id', (int) $request->query('financial_period_id'));
        return response()->json(['budgets' => $query->orderByDesc('id')->get()]);
    }

    public function storeBudget(Request $request)
    {
        $this->authorizeFinance($request, 'finance.budgets.manage');
        $tenant = $this->tenant($request);
        $data = $request->validate([
            'financial_period_id' => ['required', 'integer'],
            'code' => ['required', 'string', 'max:40', Rule::unique('finance_budgets')->where('institution_id', $tenant)],
            'name' => ['required', 'string', 'max:160'],
            'notes' => ['nullable', 'string'],
            'lines' => ['required', 'array', 'min:1'],
            'lines.*.finance_account_id' => ['required', 'integer', 'distinct'],
            'lines.*.allocated_amount' => ['required', 'numeric', 'min:0.01'],
            'lines.*.notes' => ['nullable', 'string'],
        ]);
        $period = FinancialPeriod::where('institution_id', $tenant)->findOrFail($data['financial_period_id']);
        abort_unless($period->status === 'open', 422, 'Budgets can only be prepared for an open financial period.');
        $ids = collect($data['lines'])->pluck('finance_account_id')->unique();
        $valid = FinanceAccount::where('institution_id', $tenant)->where('status', 'active')->whereIn('id', $ids)->whereIn('account_type', ['expense', 'asset'])->pluck('id');
        abort_unless($valid->count() === $ids->count(), 422, 'Budget lines must reference active expense or asset accounts in this institution.');
        $budget = DB::transaction(function () use ($data, $tenant, $request) {
            $budget = FinanceBudget::create([
                'institution_id' => $tenant, 'financial_period_id' => $data['financial_period_id'],
                'code' => $data['code'], 'name' => $data['name'], 'notes' => $data['notes'] ?? null,
                'status' => 'draft', 'prepared_by' => $request->user()->id,
            ]);
            foreach ($data['lines'] as $line) $budget->lines()->create($line);
            return $budget;
        });
        $this->audit->record($request, event: 'finance.budget_created', module: 'institution', subject: $budget, newValues: $budget->load('lines')->toArray(), institutionId: $tenant);
        return response()->json(['message' => 'Draft budget created.', 'budget' => $budget->load('period:id,name', 'lines.account:id,code,name')], 201);
    }

    public function submitBudget(Request $request, int $id)
    {
        $this->authorizeFinance($request, 'finance.budgets.manage');
        $tenant = $this->tenant($request);
        $budget = FinanceBudget::where('institution_id', $tenant)->with('lines')->findOrFail($id);
        abort_unless($budget->status === 'draft' && $budget->lines->isNotEmpty(), 422, 'Only non-empty draft budgets can be submitted.');
        $period = FinancialPeriod::where('institution_id', $tenant)->findOrFail($budget->financial_period_id);
        abort_unless($period->status === 'open', 422, 'Budgets cannot be submitted for a closed financial period.');
        $budget->update(['status' => 'submitted', 'submitted_at' => now()]);
        $this->audit->record($request, event: 'finance.budget_submitted', module: 'institution', subject: $budget, newValues: $budget->fresh()->toArray(), institutionId: $tenant);
        return response()->json(['message' => 'Budget submitted for approval.', 'budget' => $budget->fresh(['period', 'lines.account'])]);
    }

    public function approveBudget(Request $request, int $id)
    {
        $this->authorizeFinance($request, 'finance.budgets.approve');
        $tenant = $this->tenant($request);
        $budget = FinanceBudget::where('institution_id', $tenant)->findOrFail($id);
        abort_unless($budget->status === 'submitted', 422, 'Only submitted budgets can be approved.');
        $period = FinancialPeriod::where('institution_id', $tenant)->findOrFail($budget->financial_period_id);
        abort_unless($period->status === 'open', 422, 'Budgets cannot be approved for a closed financial period.');
        abort_if((int) $budget->prepared_by === (int) $request->user()->id, 403, 'The budget preparer cannot approve their own budget.');
        $before = $budget->toArray();
        $budget->update(['status' => 'approved', 'approved_by' => $request->user()->id, 'approved_at' => now()]);
        $this->audit->record($request, event: 'finance.budget_approved', module: 'institution', subject: $budget, oldValues: $before, newValues: $budget->fresh()->toArray(), institutionId: $tenant);
        return response()->json(['message' => 'Budget approved.', 'budget' => $budget->fresh(['period', 'lines.account'])]);
    }

    public function rejectBudget(Request $request, int $id)
    {
        $this->authorizeFinance($request, 'finance.budgets.approve');
        $tenant = $this->tenant($request);
        $budget = FinanceBudget::where('institution_id', $tenant)->findOrFail($id);
        abort_unless($budget->status === 'submitted', 422, 'Only submitted budgets can be rejected.');
        $period = FinancialPeriod::where('institution_id', $tenant)->findOrFail($budget->financial_period_id);
        abort_unless($period->status === 'open', 422, 'Budgets cannot be rejected for a closed financial period.');
        abort_if((int) $budget->prepared_by === (int) $request->user()->id, 403, 'The budget preparer cannot reject their own budget.');
        $data = $request->validate(['rejection_reason' => ['required', 'string', 'min:5', 'max:2000']]);
        $before = $budget->toArray();
        $budget->update([
            'status' => 'rejected',
            'rejected_by' => $request->user()->id,
            'rejected_at' => now(),
            'rejection_reason' => $data['rejection_reason'],
        ]);
        $this->audit->record($request, event: 'finance.budget_rejected', module: 'institution', subject: $budget, oldValues: $before, newValues: $budget->fresh()->toArray(), institutionId: $tenant);
        return response()->json(['message' => 'Budget rejected.', 'budget' => $budget->fresh(['period', 'lines.account'])]);
    }

    public function reopenPeriod(Request $request, int $id)
    {
        $this->authorizeFinance($request, 'finance.accounting.manage');
        $tenant = $this->tenant($request);
        $period = FinancialPeriod::where('institution_id', $tenant)->findOrFail($id);
        abort_unless($period->status === 'closed', 422, 'Only closed financial periods can be reopened.');
        $before = $period->toArray();
        $period->update(['status' => 'open', 'closed_at' => null, 'closed_by' => null]);
        $this->audit->record($request, event: 'finance.period_reopened', module: 'institution', subject: $period, oldValues: $before, newValues: $period->fresh()->toArray(), institutionId: $tenant);
        return response()->json(['message' => 'Financial period reopened.', 'period' => $period->fresh()]);
    }

    public function reverseJournal(Request $request, int $id)
    {
        $this->authorizeFinance($request, 'finance.accounting.post');
        $tenant = $this->tenant($request);
        $data = $request->validate([
            'reason' => ['required', 'string', 'min:3', 'max:500'],
            'entry_date' => ['nullable', 'date'],
        ]);
        $result = DB::transaction(function () use ($tenant, $id, $request, $data) {
            $original = JournalEntry::where('institution_id', $tenant)->with('lines')->lockForUpdate()->findOrFail($id);
            abort_unless($original->status === 'posted', 422, 'Only posted journal entries can be reversed.');
            $period = FinancialPeriod::where('institution_id', $tenant)->lockForUpdate()->findOrFail($original->financial_period_id);
            abort_unless($period->status === 'open', 422, 'Cannot reverse a journal entry in a closed financial period.');

            $entryDate = $data['entry_date'] ?? now()->format('Y-m-d');
            if ($entryDate < $period->starts_on->format('Y-m-d') || $entryDate > $period->ends_on->format('Y-m-d')) {
                $entryDate = $period->ends_on->format('Y-m-d');
            }

            $sequence = JournalEntry::where('institution_id', $tenant)->lockForUpdate()->count() + 1;
            $reversal = JournalEntry::create([
                'institution_id' => $tenant,
                'financial_period_id' => $period->id,
                'entry_number' => 'JE-' . now()->format('Y') . '-' . str_pad((string) $sequence, 6, '0', STR_PAD_LEFT),
                'entry_date' => $entryDate,
                'description' => 'Reversal of ' . $original->entry_number . ': ' . $data['reason'],
                'status' => 'posted',
                'created_by' => $request->user()->id,
                'posted_by' => $request->user()->id,
                'posted_at' => now(),
            ]);

            foreach ($original->lines as $index => $line) {
                $reversal->lines()->create([
                    'finance_account_id' => $line->finance_account_id,
                    'line_number' => $index + 1,
                    'description' => 'Reversal: ' . ($line->description ?? $original->description),
                    'debit' => $line->credit,
                    'credit' => $line->debit,
                ]);
            }

            $original->update(['status' => 'reversed']);
            return ['original' => $original->fresh(['period', 'lines.account']), 'reversal' => $reversal->fresh(['period', 'lines.account'])];
        });
        $this->audit->record($request, event: 'finance.journal_reversed', module: 'institution', subject: $result['original'], newValues: ['reversal_id' => $result['reversal']->id, 'reason' => $data['reason']], institutionId: $tenant);
        return response()->json(['message' => 'Journal entry reversed.', 'original' => $result['original'], 'reversal' => $result['reversal']]);
    }

    public function financialStatements(Request $request)
    {
        $this->authorizeFinance($request, 'finance.accounting.view');
        $tenant = $this->tenant($request);
        $request->validate(['financial_period_id' => ['required', 'integer']]);
        $period = FinancialPeriod::where('institution_id', $tenant)->findOrFail((int) $request->query('financial_period_id'));

        $rows = FinanceAccount::where('finance_accounts.institution_id', $tenant)
            ->where('finance_accounts.status', 'active')
            ->leftJoin('journal_entries', function ($join) use ($tenant, $period) {
                $join->on('finance_accounts.institution_id', '=', 'journal_entries.institution_id')
                    ->where('journal_entries.institution_id', '=', $tenant)
                    ->where('journal_entries.financial_period_id', '=', $period->id)
                    ->where('journal_entries.status', '=', 'posted');
            })
            ->leftJoin('journal_entry_lines', function ($join) {
                $join->on('journal_entries.id', '=', 'journal_entry_lines.journal_entry_id')
                    ->on('finance_accounts.id', '=', 'journal_entry_lines.finance_account_id');
            })
            ->groupBy('finance_accounts.id', 'finance_accounts.code', 'finance_accounts.name', 'finance_accounts.account_type', 'finance_accounts.normal_balance')
            ->orderBy('finance_accounts.code')
            ->get([
                'finance_accounts.id', 'finance_accounts.code', 'finance_accounts.name',
                'finance_accounts.account_type', 'finance_accounts.normal_balance',
                DB::raw('COALESCE(SUM(journal_entry_lines.debit),0) as debit_total'),
                DB::raw('COALESCE(SUM(journal_entry_lines.credit),0) as credit_total'),
            ])->map(function ($row) {
                $debit = (float) $row->debit_total;
                $credit = (float) $row->credit_total;
                $row->net_amount = $row->normal_balance === 'credit' ? round($credit - $debit, 2) : round($debit - $credit, 2);
                return $row;
            });

        $revenues = $rows->where('account_type', 'income')->values();
        $expenses = $rows->where('account_type', 'expense')->values();
        $assets = $rows->where('account_type', 'asset')->values();
        $liabilities = $rows->where('account_type', 'liability')->values();
        $equity = $rows->where('account_type', 'equity')->values();

        $totalRevenue = round((float) $revenues->sum('net_amount'), 2);
        $totalExpense = round((float) $expenses->sum('net_amount'), 2);
        $netSurplus = round($totalRevenue - $totalExpense, 2);

        $totalAssets = round((float) $assets->sum('net_amount'), 2);
        $totalLiabilities = round((float) $liabilities->sum('net_amount'), 2);
        $totalEquity = round((float) $equity->sum('net_amount'), 2);

        return response()->json([
            'period' => $period,
            'income_and_expenditure' => [
                'revenues' => $revenues,
                'expenses' => $expenses,
                'total_revenue' => $totalRevenue,
                'total_expense' => $totalExpense,
                'net_surplus' => $netSurplus,
            ],
            'balance_sheet' => [
                'assets' => $assets,
                'liabilities' => $liabilities,
                'equity' => $equity,
                'total_assets' => $totalAssets,
                'total_liabilities' => $totalLiabilities,
                'total_equity_and_surplus' => round($totalEquity + $netSurplus, 2),
            ],
        ]);
    }

    public function reconciliation(Request $request)
    {
        $this->authorizeFinance($request, 'finance.accounting.view');
        $tenant = $this->tenant($request);

        $paymentsTotal = (float) DB::table('fee_payments')
            ->where('institution_id', $tenant)
            ->where('status', 'completed')
            ->sum('amount');

        $refundsTotal = (float) DB::table('fee_refunds')
            ->where('institution_id', $tenant)
            ->where('status', 'processed')
            ->sum('amount');

        $postedJournalDebits = (float) DB::table('journal_entry_lines')
            ->join('journal_entries', 'journal_entries.id', '=', 'journal_entry_lines.journal_entry_id')
            ->where('journal_entries.institution_id', $tenant)
            ->where('journal_entries.status', 'posted')
            ->sum('journal_entry_lines.debit');

        $postedJournalCredits = (float) DB::table('journal_entry_lines')
            ->join('journal_entries', 'journal_entries.id', '=', 'journal_entry_lines.journal_entry_id')
            ->where('journal_entries.institution_id', $tenant)
            ->where('journal_entries.status', 'posted')
            ->sum('journal_entry_lines.credit');

        $netCollections = round($paymentsTotal - $refundsTotal, 2);

        return response()->json([
            'fee_collections_total' => round($paymentsTotal, 2),
            'fee_refunds_total' => round($refundsTotal, 2),
            'net_fee_collections' => $netCollections,
            'gl_posted_debits' => round($postedJournalDebits, 2),
            'gl_posted_credits' => round($postedJournalCredits, 2),
            'gl_balanced' => abs($postedJournalDebits - $postedJournalCredits) < 0.01,
            'collection_vs_gl_variance' => round($netCollections - $postedJournalCredits, 2),
        ]);
    }

    public function reviseBudget(Request $request, int $id)
    {
        $this->authorizeFinance($request, 'finance.budgets.manage');
        $tenant = $this->tenant($request);
        $budget = FinanceBudget::where('institution_id', $tenant)->with('lines')->findOrFail($id);
        abort_unless(in_array($budget->status, ['approved', 'rejected', 'draft'], true), 422, 'Only draft, approved, or rejected budgets can be revised.');
        $data = $request->validate([
            'title' => ['nullable', 'string', 'max:255'],
            'revision_reason' => ['required', 'string', 'min:3', 'max:500'],
            'lines' => ['required', 'array', 'min:1'],
            'lines.*.finance_account_id' => ['required', 'integer'],
            'lines.*.allocated_amount' => ['required', 'numeric', 'min:0'],
            'lines.*.notes' => ['nullable', 'string', 'max:255'],
        ]);

        $revised = DB::transaction(function () use ($budget, $tenant, $request, $data) {
            $total = collect($data['lines'])->sum(fn ($l) => (float) $l['allocated_amount']);
            $newBudget = FinanceBudget::create([
                'institution_id' => $tenant,
                'financial_period_id' => $budget->financial_period_id,
                'code' => $budget->code . '-R' . now()->format('His'),
                'name' => $data['title'] ?? ($budget->name . ' (Revised)'),
                'department_name' => $budget->department_name,
                'total_allocated' => $total,
                'status' => 'draft',
                'prepared_by' => $request->user()->id,
                'notes' => 'Revision of ' . $budget->code . ': ' . $data['revision_reason'],
            ]);
            foreach ($data['lines'] as $line) {
                $newBudget->lines()->create([
                    'finance_account_id' => $line['finance_account_id'],
                    'allocated_amount' => $line['allocated_amount'],
                    'notes' => $line['notes'] ?? null,
                ]);
            }
            return $newBudget->fresh(['period', 'lines.account']);
        });
        $this->audit->record($request, event: 'finance.budget_revised', module: 'institution', subject: $revised, newValues: $revised->toArray(), institutionId: $tenant);
        return response()->json(['message' => 'Budget revision created as draft.', 'budget' => $revised], 201);
    }

    public function budgetVariance(Request $request)
    {
        $this->authorizeFinance($request, 'finance.budgets.view');
        $tenant = $this->tenant($request);
        $query = FinanceBudget::where('institution_id', $tenant)->with(['period:id,name', 'lines.account:id,code,name']);
        if ($request->filled('financial_period_id')) {
            $query->where('financial_period_id', (int) $request->query('financial_period_id'));
        }
        $budgets = $query->orderByDesc('id')->get();

        $encumberedTotal = (float) DB::table('finance_purchase_orders')
            ->where('institution_id', $tenant)
            ->whereIn('status', ['approved', 'partially_received'])
            ->sum('total_amount');

        $rows = $budgets->map(function ($b) use ($tenant, $encumberedTotal) {
            $accountIds = $b->lines->pluck('finance_account_id')->filter()->values();
            $actual = 0.0;
            if ($accountIds->isNotEmpty()) {
                $actual = (float) DB::table('journal_entry_lines')
                    ->join('journal_entries', 'journal_entries.id', '=', 'journal_entry_lines.journal_entry_id')
                    ->where('journal_entries.institution_id', $tenant)
                    ->where('journal_entries.financial_period_id', $b->financial_period_id)
                    ->where('journal_entries.status', 'posted')
                    ->whereIn('journal_entry_lines.finance_account_id', $accountIds)
                    ->sum('journal_entry_lines.debit');
            }
            $allocated = (float) $b->total_allocated;
            $utilizationPct = $allocated > 0 ? round(($actual / $allocated) * 100, 2) : 0.0;
            return [
                'id' => $b->id,
                'budget_code' => $b->code,
                'name' => $b->name,
                'department_name' => $b->department_name,
                'status' => $b->status,
                'allocated_amount' => round($allocated, 2),
                'encumbered_amount' => round($encumberedTotal, 2),
                'actual_amount' => round($actual, 2),
                'available_balance' => round($allocated - $actual - $encumberedTotal, 2),
                'utilization_percent' => $utilizationPct,
                'threshold_alert' => $utilizationPct >= 85,
            ];
        });

        return response()->json(['variance_report' => $rows]);
    }
}
