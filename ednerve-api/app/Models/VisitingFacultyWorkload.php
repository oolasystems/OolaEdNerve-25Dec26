<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class VisitingFacultyWorkload extends Model
{
    protected $fillable = [
        'institution_id', 'appointment_id', 'subject_allocation_id',
        'week_start_date', 'month', 'lecture_hours', 'tutorial_hours',
        'practical_hours', 'total_hours', 'calculated_honorarium', 'status', 'notes',
    ];
    protected $casts = [
        'lecture_hours' => 'integer',
        'tutorial_hours' => 'integer',
        'practical_hours' => 'integer',
        'total_hours' => 'integer',
        'calculated_honorarium' => 'decimal:2',
    ];

    public function institution(): BelongsTo { return $this->belongsTo(Institution::class); }
    public function appointment(): BelongsTo { return $this->belongsTo(VisitingFacultyAppointment::class); }
    public function subjectAllocation(): BelongsTo { return $this->belongsTo(VisitingFacultySubjectAllocation::class); }
}
