<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class FinanceAccountingSeeder extends Seeder
{
    public function run(): void
    {
        $accounts = [
            ['code' => '1000', 'name' => 'Cash in Hand', 'account_type' => 'asset', 'normal_balance' => 'debit'],
            ['code' => '1010', 'name' => 'Bank Accounts', 'account_type' => 'asset', 'normal_balance' => 'debit'],
            ['code' => '1100', 'name' => 'Student Fee Receivables', 'account_type' => 'asset', 'normal_balance' => 'debit'],
            ['code' => '2000', 'name' => 'Accounts Payable', 'account_type' => 'liability', 'normal_balance' => 'credit'],
            ['code' => '2100', 'name' => 'Statutory Tax Payable', 'account_type' => 'liability', 'normal_balance' => 'credit'],
            ['code' => '3000', 'name' => 'Institution Capital / Fund', 'account_type' => 'equity', 'normal_balance' => 'credit'],
            ['code' => '4000', 'name' => 'Tuition Fee Income', 'account_type' => 'income', 'normal_balance' => 'credit'],
            ['code' => '4100', 'name' => 'Other Fee and Service Income', 'account_type' => 'income', 'normal_balance' => 'credit'],
            ['code' => '5000', 'name' => 'Salary and Staff Expenses', 'account_type' => 'expense', 'normal_balance' => 'debit'],
            ['code' => '5100', 'name' => 'Administrative Expenses', 'account_type' => 'expense', 'normal_balance' => 'debit'],
            ['code' => '5200', 'name' => 'Utilities and Maintenance', 'account_type' => 'expense', 'normal_balance' => 'debit'],
        ];

        foreach (DB::table('institutions')->get(['id']) as $institution) {
            foreach ($accounts as $account) {
                DB::table('finance_accounts')->updateOrInsert(
                    ['institution_id' => $institution->id, 'code' => $account['code']],
                    $account + [
                        'parent_id' => null,
                        'is_control_account' => false,
                        'status' => 'active',
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]
                );
            }
        }
    }
}
