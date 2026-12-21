<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class FinanceBudget extends Model
{
    protected $fillable = [
        'institution_id', 'financial_period_id', 'code', 'name', 'status',
        'notes', 'prepared_by', 'approved_by', 'submitted_at', 'approved_at', 'rejected_by', 'rejected_at', 'rejection_reason',
    ];

    protected $casts = ['submitted_at' => 'datetime', 'approved_at' => 'datetime', 'rejected_at' => 'datetime'];

    public function period(): BelongsTo
    {
        return $this->belongsTo(FinancialPeriod::class, 'financial_period_id');
    }

    public function lines(): HasMany
    {
        return $this->hasMany(FinanceBudgetLine::class)->with('account');
    }
}
