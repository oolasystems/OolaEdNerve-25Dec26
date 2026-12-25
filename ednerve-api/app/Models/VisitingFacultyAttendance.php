<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class VisitingFacultyAttendance extends Model
{
    protected $fillable = [
        'institution_id', 'appointment_id', 'subject_allocation_id',
        'attendance_date', 'lecture_type', 'hours_conducted', 'hours_scheduled',
        'student_count', 'status', 'leave_type', 'remarks',
    ];
    protected $casts = [
        'attendance_date' => 'date',
        'hours_conducted' => 'integer',
        'hours_scheduled' => 'integer',
        'student_count' => 'integer',
    ];

    public function institution(): BelongsTo { return $this->belongsTo(Institution::class); }
    public function appointment(): BelongsTo { return $this->belongsTo(VisitingFacultyAppointment::class); }
    public function subjectAllocation(): BelongsTo { return $this->belongsTo(VisitingFacultySubjectAllocation::class); }
}
