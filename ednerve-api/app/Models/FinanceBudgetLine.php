<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class FinanceBudgetLine extends Model
{
    protected $fillable = [
        'finance_budget_id', 'finance_account_id', 'allocated_amount', 'notes',
    ];

    protected $casts = ['allocated_amount' => 'decimal:2'];

    public function account(): BelongsTo
    {
        return $this->belongsTo(FinanceAccount::class, 'finance_account_id');
    }
}
