<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StudentEnrolment extends Model
{
    protected $fillable = [
        'institution_id', 'student_profile_id', 'admission_applicant_id', 'application_id',
        'programme_id', 'academic_session_id', 'academic_section_id', 'faculty_id',
        'school_id', 'academic_unit_id', 'enrolment_number', 'prn', 'status',
        'admitted_on', 'enrolled_at', 'left_on', 'programme_code_snapshot',
        'faculty_code_snapshot', 'school_code_snapshot', 'department_code_snapshot',
        'identifier_rule_snapshot', 'identifier_components_snapshot', 'metadata',
    ];

    protected $casts = [
        'admitted_on' => 'date',
        'enrolled_at' => 'datetime',
        'left_on' => 'date',
        'identifier_rule_snapshot' => 'array',
        'identifier_components_snapshot' => 'array',
        'metadata' => 'array',
    ];

    public function studentProfile(): BelongsTo { return $this->belongsTo(StudentProfile::class); }
    public function programme(): BelongsTo { return $this->belongsTo(Programme::class); }
    public function academicSession(): BelongsTo { return $this->belongsTo(AcademicSession::class); }
}
