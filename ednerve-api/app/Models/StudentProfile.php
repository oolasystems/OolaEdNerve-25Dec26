<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class StudentProfile extends Model
{
    protected $fillable = [
        'institution_id',
        'user_id',
        'application_number',
        'registration_number',
        'programme_id',
        'academic_session_id',
        'academic_section_id',
        'enrollment_status',
        'admitted_on',
        'left_on',
        'father_name',
        'mother_name',
        'dob',
        'gender',
        'nationality',
        'category',
        'guardian_name',
        'guardian_relation',
        'guardian_phone',
        'address_line',
        'city',
        'state',
        'pin_code',
        'remarks',
    ];

    protected $casts = [
        'admitted_on' => 'date',
        'left_on' => 'date',
        'dob' => 'date',
    ];

    public function enrolments(): HasMany
    {
        return $this->hasMany(StudentEnrolment::class, 'student_profile_id');
    }

    public function institution(): BelongsTo
    {
        return $this->belongsTo(Institution::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function programme(): BelongsTo
    {
        return $this->belongsTo(Programme::class);
    }

    public function academicSection(): BelongsTo
    {
        return $this->belongsTo(AcademicSection::class, 'academic_section_id');
    }

    public function academicSession(): BelongsTo
    {
        return $this->belongsTo(AcademicSession::class, 'academic_session_id');
    }

    public function documents(): HasMany
    {
        // Composite DB foreign key enforces matching institution_id/profile.
        return $this->hasMany(StudentDocument::class, 'student_profile_id');
    }

    public function certificates(): HasMany
    {
        // Composite DB foreign key enforces matching institution_id/profile.
        return $this->hasMany(StudentCertificate::class, 'student_profile_id');
    }
}
