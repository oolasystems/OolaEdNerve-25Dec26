<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class VisitingFacultySubjectAllocation extends Model
{
    protected $fillable = [
        'institution_id', 'appointment_id', 'subject_id',
        'academic_session_id', 'academic_section_id',
        'lecture_hours_per_week', 'tutorial_hours_per_week', 'practical_hours_per_week',
        'honorarium_per_hour', 'allocation_type', 'status', 'notes',
    ];
    protected $casts = [
        'lecture_hours_per_week' => 'integer',
        'tutorial_hours_per_week' => 'integer',
        'practical_hours_per_week' => 'integer',
        'honorarium_per_hour' => 'decimal:2',
    ];

    public function institution(): BelongsTo { return $this->belongsTo(Institution::class); }
    public function appointment(): BelongsTo { return $this->belongsTo(VisitingFacultyAppointment::class); }
    public function subject(): BelongsTo { return $this->belongsTo(Subject::class); }
    public function academicSession(): BelongsTo { return $this->belongsTo(AcademicSession::class); }
    public function academicSection(): BelongsTo { return $this->belongsTo(AcademicSection::class); }
}
