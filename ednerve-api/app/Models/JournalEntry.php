<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class JournalEntry extends Model
{
    protected $fillable = [
        'institution_id', 'financial_period_id', 'entry_number', 'entry_date',
        'description', 'status', 'created_by', 'posted_by', 'posted_at',
    ];

    protected $casts = ['entry_date' => 'date:Y-m-d', 'posted_at' => 'datetime'];

    public function period(): BelongsTo
    {
        return $this->belongsTo(FinancialPeriod::class, 'financial_period_id');
    }

    public function lines(): HasMany
    {
        return $this->hasMany(JournalEntryLine::class)->orderBy('line_number');
    }
}
