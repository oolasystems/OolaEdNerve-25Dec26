<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class VisitingFacultyCategory extends Model
{
    protected $fillable = [
        'institution_id', 'category_code', 'name', 'description',
        'base_honorarium_rate', 'ta_rate', 'da_rate', 'other_expense_rate',
        'max_hours_per_week', 'max_hours_per_semester', 'is_active',
    ];
    protected $casts = [
        'base_honorarium_rate' => 'decimal:2',
        'ta_rate' => 'decimal:2',
        'da_rate' => 'decimal:2',
        'other_expense_rate' => 'decimal:2',
        'max_hours_per_week' => 'integer',
        'max_hours_per_semester' => 'integer',
        'is_active' => 'boolean',
    ];

    public function institution(): BelongsTo { return $this->belongsTo(Institution::class); }
    public function appointments(): HasMany { return $this->hasMany(VisitingFacultyAppointment::class); }
    public function rateSettings(): HasMany { return $this->hasMany(VisitingFacultyRateSetting::class); }
}
