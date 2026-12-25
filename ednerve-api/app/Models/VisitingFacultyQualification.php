<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class VisitingFacultyQualification extends Model
{
    protected $fillable = [
        'institution_id', 'external_person_id', 'qualification_type',
        'qualification_name', 'institution_name', 'field_of_study',
        'year_of_completion', 'grade_or_division', 'details', 'is_primary',
    ];
    protected $casts = [
        'year_of_completion' => 'date',
        'is_primary' => 'boolean',
    ];

    public function institution(): BelongsTo { return $this->belongsTo(Institution::class); }
    public function externalPerson(): BelongsTo { return $this->belongsTo(ExternalPersonProfile::class, 'external_person_id'); }
}
