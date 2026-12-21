<?php

namespace Tests\Feature;

use App\Models\Institution;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class FinanceAccountingTest extends TestCase
{
    use RefreshDatabase;

    private Institution $institution;
    private Role $financeRole;
    private User $financeOfficer;

    protected function setUp(): void
    {
        parent::setUp();

        $this->institution = Institution::create([
            'code' => 'ACT',
            'name' => 'Accounting Test Institution',
            'slug' => 'act',
            'institution_type' => 'university',
            'country' => 'India',
            'status' => 'active',
        ]);

        $this->financeRole = Role::create([
            'code' => 'finance_officer',
            'name' => 'Finance Officer',
            'status' => 'active',
        ]);
        $this->artisan('db:seed', ['--class' => 'PermissionSeeder']);

        // Assign permissions through the same Eloquent relationship used by
        // User::hasPermission(), then verify the effective authorization state.
        $permissionIds = \App\Models\Permission::query()
            ->whereIn('code', [
                'finance.accounting.view',
                'finance.accounting.manage',
                'finance.accounting.post',
                'finance.budgets.view',
                'finance.budgets.manage',
                'finance.budgets.approve',
            ])
            ->where('status', 'active')
            ->pluck('id')
            ->all();

        $this->financeRole->permissions()->syncWithoutDetaching($permissionIds);

        $this->financeOfficer = $this->createOfficer('finance.one@test');
        foreach ([
            'finance.accounting.view',
            'finance.accounting.manage',
            'finance.accounting.post',
            'finance.budgets.view',
            'finance.budgets.manage',
            'finance.budgets.approve',
        ] as $permission) {
            $this->assertTrue(
                $this->financeOfficer->fresh()->hasPermission($permission),
                "Finance test user is missing {$permission}."
            );
        }
        Sanctum::actingAs($this->financeOfficer);
    }

    private function createOfficer(string $email): User
    {
        $user = User::create([
            'account_type' => 'institution',
            'institution_id' => $this->institution->id,
            'name' => 'Finance Officer',
            'email' => $email,
            'password' => Hash::make('StrongPass@123'),
            'status' => 'active',
        ]);

        \DB::table('user_role_assignments')->insert([
            'institution_id' => $this->institution->id,
            'user_id' => $user->id,
            'role_id' => $this->financeRole->id,
            'academic_unit_id' => null,
            'is_primary' => true,
            'status' => 'active',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return $user;
    }

    private function createPeriod(): int
    {
        $response = $this->postJson('/api/finance/periods', [
            'name' => 'FY 2026-27',
            'starts_on' => '2026-04-01',
            'ends_on' => '2027-03-31',
        ])->assertCreated();

        return (int) $response->json('period.id');
    }

    private function createAccount(string $code, string $name, string $type): int
    {
        $response = $this->postJson('/api/finance/accounts', [
            'code' => $code,
            'name' => $name,
            'account_type' => $type,
        ])->assertCreated();

        return (int) $response->json('account.id');
    }

    public function test_finance_officer_can_create_period_and_accounts(): void
    {
        $periodId = $this->createPeriod();
        $accountId = $this->createAccount('1000', 'Bank', 'asset');

        $this->assertDatabaseHas('financial_periods', [
            'id' => $periodId,
            'institution_id' => $this->institution->id,
            'status' => 'open',
        ]);
        $this->assertDatabaseHas('finance_accounts', [
            'id' => $accountId,
            'institution_id' => $this->institution->id,
            'normal_balance' => 'debit',
        ]);
    }

    public function test_journal_entries_must_balance_and_posted_entries_feed_trial_balance(): void
    {
        $periodId = $this->createPeriod();
        $bankId = $this->createAccount('1000', 'Bank', 'asset');
        $incomeId = $this->createAccount('4000', 'Tuition Income', 'income');

        $this->postJson('/api/finance/journals', [
            'financial_period_id' => $periodId,
            'entry_date' => '2026-08-01',
            'description' => 'Unbalanced test',
            'lines' => [
                ['finance_account_id' => $bankId, 'debit' => 500, 'credit' => 0],
                ['finance_account_id' => $incomeId, 'debit' => 0, 'credit' => 450],
            ],
        ])->assertUnprocessable();

        $created = $this->postJson('/api/finance/journals', [
            'financial_period_id' => $periodId,
            'entry_date' => '2026-08-01',
            'description' => 'Tuition fee receipt',
            'lines' => [
                ['finance_account_id' => $bankId, 'debit' => 500, 'credit' => 0],
                ['finance_account_id' => $incomeId, 'debit' => 0, 'credit' => 500],
            ],
        ])->assertCreated();

        $journalId = (int) $created->json('journal_entry.id');
        $this->postJson("/api/finance/journals/{$journalId}/post")
            ->assertOk()
            ->assertJsonPath('journal_entry.status', 'posted');

        $trialBalance = $this->getJson("/api/finance/trial-balance?financial_period_id={$periodId}")
            ->assertOk();
        $this->assertEquals(500, (float) $trialBalance->json('totals.debit'));
        $this->assertEquals(500, (float) $trialBalance->json('totals.credit'));
    }

    public function test_journal_cannot_use_an_account_from_another_institution(): void
    {
        $periodId = $this->createPeriod();
        $foreign = Institution::create([
            'code' => 'OTH',
            'name' => 'Other Institution',
            'slug' => 'oth',
            'institution_type' => 'college',
            'country' => 'India',
            'status' => 'active',
        ]);
        $foreignAccountId = \DB::table('finance_accounts')->insertGetId([
            'institution_id' => $foreign->id,
            'code' => '1000',
            'name' => 'Foreign Bank',
            'account_type' => 'asset',
            'normal_balance' => 'debit',
            'is_control_account' => false,
            'status' => 'active',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->postJson('/api/finance/journals', [
            'financial_period_id' => $periodId,
            'entry_date' => '2026-08-01',
            'description' => 'Cross institution attempt',
            'lines' => [
                ['finance_account_id' => $foreignAccountId, 'debit' => 100, 'credit' => 0],
                ['finance_account_id' => $foreignAccountId, 'debit' => 0, 'credit' => 100],
            ],
        ])->assertUnprocessable();
    }

    public function test_budget_requires_separate_approver(): void
    {
        $periodId = $this->createPeriod();
        $salaryId = $this->createAccount('5000', 'Salaries', 'expense');
        $utilitiesId = $this->createAccount('5100', 'Utilities', 'expense');

        $created = $this->postJson('/api/finance/budgets', [
            'financial_period_id' => $periodId,
            'code' => 'BUD-001',
            'name' => 'Academic Operations',
            'lines' => [
                ['finance_account_id' => $salaryId, 'allocated_amount' => 100000],
                ['finance_account_id' => $utilitiesId, 'allocated_amount' => 25000],
            ],
        ])->assertCreated();

        $budgetId = (int) $created->json('budget.id');
        $this->postJson("/api/finance/budgets/{$budgetId}/submit")
            ->assertOk()
            ->assertJsonPath('budget.status', 'submitted');

        $this->postJson("/api/finance/budgets/{$budgetId}/approve")
            ->assertForbidden();

        $approver = $this->createOfficer('finance.two@test');
        Sanctum::actingAs($approver);
        $this->postJson("/api/finance/budgets/{$budgetId}/approve")
            ->assertOk()
            ->assertJsonPath('budget.status', 'approved');

        $this->assertDatabaseHas('finance_budget_lines', [
            'finance_budget_id' => $budgetId,
            'finance_account_id' => $salaryId,
            'allocated_amount' => 100000,
        ]);
    }

    public function test_budget_can_be_rejected_with_reason_by_a_different_approver(): void
    {
        $periodId = $this->createPeriod();
        $expenseId = $this->createAccount('5300', 'Laboratory Expenses', 'expense');

        $created = $this->postJson('/api/finance/budgets', [
            'financial_period_id' => $periodId,
            'code' => 'BUD-REJ-001',
            'name' => 'Laboratory Budget',
            'lines' => [
                ['finance_account_id' => $expenseId, 'allocated_amount' => 50000],
            ],
        ])->assertCreated();

        $budgetId = (int) $created->json('budget.id');
        $this->postJson("/api/finance/budgets/{$budgetId}/submit")->assertOk();

        $approver = $this->createOfficer('finance.reject@test');
        Sanctum::actingAs($approver);

        $this->postJson("/api/finance/budgets/{$budgetId}/reject", [
            'rejection_reason' => 'Please revise the estimate and supporting justification.',
        ])->assertOk()->assertJsonPath('budget.status', 'rejected');

        $this->assertDatabaseHas('finance_budgets', [
            'id' => $budgetId,
            'status' => 'rejected',
            'rejection_reason' => 'Please revise the estimate and supporting justification.',
        ]);
    }

    public function test_period_can_be_closed_and_reopened(): void
    {
        $periodId = $this->createPeriod();
        $this->postJson("/api/finance/periods/{$periodId}/close")
            ->assertOk()
            ->assertJsonPath('period.status', 'closed');

        $this->assertDatabaseHas('financial_periods', [
            'id' => $periodId,
            'status' => 'closed',
        ]);

        $this->postJson("/api/finance/periods/{$periodId}/reopen")
            ->assertOk()
            ->assertJsonPath('period.status', 'open');

        $this->assertDatabaseHas('financial_periods', [
            'id' => $periodId,
            'status' => 'open',
        ]);
    }

    public function test_period_cannot_be_reopened_when_not_closed(): void
    {
        $periodId = $this->createPeriod();
        $this->postJson("/api/finance/periods/{$periodId}/reopen")
            ->assertUnprocessable();
    }

    public function test_posted_journal_can_be_reversed(): void
    {
        $periodId = $this->createPeriod();
        $bankId = $this->createAccount('1000', 'Bank', 'asset');
        $incomeId = $this->createAccount('4000', 'Tuition Income', 'income');

        $created = $this->postJson('/api/finance/journals', [
            'financial_period_id' => $periodId,
            'entry_date' => '2026-08-01',
            'description' => 'Tuition fee receipt',
            'lines' => [
                ['finance_account_id' => $bankId, 'debit' => 500, 'credit' => 0],
                ['finance_account_id' => $incomeId, 'debit' => 0, 'credit' => 500],
            ],
        ])->assertCreated();

        $journalId = (int) $created->json('journal_entry.id');
        $this->postJson("/api/finance/journals/{$journalId}/post")
            ->assertOk()
            ->assertJsonPath('journal_entry.status', 'posted');

        $this->assertDatabaseHas('journal_entries', ['id' => $journalId, 'status' => 'posted']);

        $this->postJson("/api/finance/journals/{$journalId}/reverse", [
            'reason' => 'Duplicate entry corrected.',
        ])->assertOk()->assertJsonPath('original.status', 'reversed');

        $this->assertDatabaseHas('journal_entries', ['id' => $journalId, 'status' => 'reversed']);
    }

    public function test_draft_journal_cannot_be_reversed(): void
    {
        $periodId = $this->createPeriod();
        $bankId = $this->createAccount('1000', 'Bank', 'asset');
        $incomeId = $this->createAccount('4000', 'Tuition Income', 'income');

        $created = $this->postJson('/api/finance/journals', [
            'financial_period_id' => $periodId,
            'entry_date' => '2026-08-01',
            'description' => 'Draft journal',
            'lines' => [
                ['finance_account_id' => $bankId, 'debit' => 500, 'credit' => 0],
                ['finance_account_id' => $incomeId, 'debit' => 0, 'credit' => 500],
            ],
        ])->assertCreated();

        $journalId = (int) $created->json('journal_entry.id');
        $this->postJson("/api/finance/journals/{$journalId}/reverse", [
            'reason' => 'Cannot reverse draft.',
        ])->assertUnprocessable();
    }

    public function test_financial_statements_return_income_and_balance_sheet(): void
    {
        $periodId = $this->createPeriod();
        $bankId = $this->createAccount('1000', 'Bank', 'asset');
        $incomeId = $this->createAccount('4000', 'Tuition Income', 'income');
        $expenseId = $this->createAccount('5300', 'Salaries', 'expense');

        $created1 = $this->postJson('/api/finance/journals', [
            'financial_period_id' => $periodId,
            'entry_date' => '2026-08-01',
            'description' => 'Tuition fee receipt',
            'lines' => [
                ['finance_account_id' => $bankId, 'debit' => 500, 'credit' => 0],
                ['finance_account_id' => $incomeId, 'debit' => 0, 'credit' => 500],
            ],
        ])->assertCreated();

        $created2 = $this->postJson('/api/finance/journals', [
            'financial_period_id' => $periodId,
            'entry_date' => '2026-08-02',
            'description' => 'Salary payment',
            'lines' => [
                ['finance_account_id' => $bankId, 'debit' => 0, 'credit' => 200],
                ['finance_account_id' => $expenseId, 'debit' => 200, 'credit' => 0],
            ],
        ])->assertCreated();

        // Post both journals so they appear in financial statements
        $j1 = (int) $created1->json('journal_entry.id');
        $j2 = (int) $created2->json('journal_entry.id');
        $this->postJson("/api/finance/journals/{$j1}/post")->assertOk();
        $this->postJson("/api/finance/journals/{$j2}/post")->assertOk();

        $this->getJson("/api/finance/financial-statements?financial_period_id={$periodId}")
            ->assertOk()
            ->assertJsonPath('income_and_expenditure.total_revenue', 500)
            ->assertJsonPath('income_and_expenditure.total_expense', 200)
            ->assertJsonPath('income_and_expenditure.net_surplus', 300);
    }

    public function test_financial_statements_require_period(): void
    {
        $this->getJson('/api/finance/financial-statements')
            ->assertUnprocessable();
    }

    public function test_reconciliation_shows_fee_collections_and_gl(): void
    {
        $this->getJson('/api/finance/reconciliation')
            ->assertOk()
            ->assertJsonStructure([
                'fee_collections_total',
                'fee_refunds_total',
                'net_fee_collections',
                'gl_posted_debits',
                'gl_posted_credits',
                'gl_balanced',
                'collection_vs_gl_variance',
            ]);
    }

    public function test_budget_can_be_revised_from_draft(): void
    {
        $periodId = $this->createPeriod();
        $expenseId = $this->createAccount('5300', 'Laboratory Expenses', 'expense');

        $created = $this->postJson('/api/finance/budgets', [
            'financial_period_id' => $periodId,
            'code' => 'BUD-REV-001',
            'name' => 'Lab Budget',
            'lines' => [
                ['finance_account_id' => $expenseId, 'allocated_amount' => 50000],
            ],
        ])->assertCreated();

        $budgetId = (int) $created->json('budget.id');

        $this->postJson("/api/finance/budgets/{$budgetId}/revise", [
            'revision_reason' => 'Updated estimate after vendor quote.',
            'title' => 'Lab Budget Revised',
            'lines' => [
                ['finance_account_id' => $expenseId, 'allocated_amount' => 75000],
            ],
        ])->assertCreated()->assertJsonPath('budget.status', 'draft');

        $this->assertDatabaseHas('finance_budgets', [
            'code' => 'BUD-REV-001',
        ]);
        $this->assertDatabaseHas('finance_budgets', [
            'name' => 'Lab Budget Revised',
        ]);
    }

    public function test_budget_variance_returns_report(): void
    {
        $this->getJson('/api/finance/budgets/variance')
            ->assertOk()
            ->assertJsonStructure(['variance_report']);
    }
}
