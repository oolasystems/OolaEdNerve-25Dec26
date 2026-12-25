<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class VisitingFacultyRateSetting extends Model
{
    protected $fillable = [
        'institution_id', 'visiting_faculty_category_id', 'assessment_type',
        'rate_per_hour', 'ta_rate', 'da_rate', 'effective_from', 'effective_to',
        'is_active', 'notes',
    ];
    protected $casts = [
        'rate_per_hour' => 'decimal:2',
        'ta_rate' => 'decimal:2',
        'da_rate' => 'decimal:2',
        'effective_from' => 'date',
        'effective_to' => 'date',
        'is_active' => 'boolean',
    ];

    public function institution(): BelongsTo { return $this->belongsTo(Institution::class); }
    public function category(): BelongsTo { return $this->belongsTo(VisitingFacultyCategory::class, 'visiting_faculty_category_id'); }
}
