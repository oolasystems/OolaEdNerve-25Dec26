<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class FinancialPeriod extends Model
{
    protected $fillable = [
        'institution_id', 'name', 'starts_on', 'ends_on', 'status',
        'closed_by', 'closed_at',
    ];

    protected $casts = [
        'starts_on' => 'date:Y-m-d',
        'ends_on' => 'date:Y-m-d',
        'closed_at' => 'datetime',
    ];

    public function journalEntries(): HasMany
    {
        return $this->hasMany(JournalEntry::class);
    }

    public function budgets(): HasMany
    {
        return $this->hasMany(FinanceBudget::class);
    }
}
