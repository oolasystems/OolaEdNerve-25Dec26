<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProgrammeSubject extends Model
{
    public const ENTRY_TYPES = ['regular', 'lateral_entry'];
    public const REQUIREMENT_TYPES = ['core', 'elective'];

    protected $fillable = [
        'institution_id',
        'programme_id',
        'subject_id',
        'semester',
        'study_year',
        'entry_type',
        'curriculum_code',
        'lecture_hours',
        'tutorial_hours',
        'practical_hours',
        'experiential_hours',
        'theory_marks',
        'practical_marks',
        'oral_marks',
        'duration_weeks',
        'requirement_type',
        'position',
        'credit_override',
        'teaching_hours',
        'status',
    ];

    protected $casts = [
        'semester' => 'integer',
        'study_year' => 'integer',
        'lecture_hours' => 'integer',
        'tutorial_hours' => 'integer',
        'practical_hours' => 'integer',
        'experiential_hours' => 'integer',
        'theory_marks' => 'decimal:2',
        'practical_marks' => 'decimal:2',
        'oral_marks' => 'decimal:2',
        'duration_weeks' => 'decimal:1',
        'position' => 'integer',
        'credit_override' => 'decimal:1',
        'teaching_hours' => 'integer',
    ];

    public function institution(): BelongsTo
    {
        return $this->belongsTo(Institution::class);
    }

    public function programme(): BelongsTo
    {
        return $this->belongsTo(Programme::class);
    }

    public function subject(): BelongsTo
    {
        return $this->belongsTo(Subject::class);
    }
}
