<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class VisitingFacultyAppointment extends Model
{
    protected $fillable = [
        'institution_id', 'external_person_id', 'visiting_faculty_category_id',
        'academic_unit_id', 'nominated_by', 'approved_by', 'appointment_type',
        'department', 'designation', 'start_date', 'end_date',
        'contract_validity_from', 'contract_validity_to',
        'approved_hours_per_week', 'monthly_honorarium', 'status', 'notes',
    ];
    protected $casts = [
        'start_date' => 'date',
        'end_date' => 'date',
        'contract_validity_from' => 'date',
        'contract_validity_to' => 'date',
        'approved_hours_per_week' => 'integer',
        'monthly_honorarium' => 'decimal:2',
        'is_active' => 'boolean',
    ];

    public function institution(): BelongsTo { return $this->belongsTo(Institution::class); }
    public function externalPerson(): BelongsTo { return $this->belongsTo(ExternalPersonProfile::class, 'external_person_id'); }
    public function category(): BelongsTo { return $this->belongsTo(VisitingFacultyCategory::class, 'visiting_faculty_category_id'); }
    public function academicUnit(): BelongsTo { return $this->belongsTo(AcademicUnit::class); }
    public function nominator(): BelongsTo { return $this->belongsTo(User::class, 'nominated_by'); }
    public function approver(): BelongsTo { return $this->belongsTo(User::class, 'approved_by'); }
    public function subjectAllocations(): HasMany { return $this->hasMany(VisitingFacultySubjectAllocation::class); }
    public function workloads(): HasMany { return $this->hasMany(VisitingFacultyWorkload::class); }
    public function attendance(): HasMany { return $this->hasMany(VisitingFacultyAttendance::class); }
    public function claims(): HasMany { return $this->hasMany(VisitingFacultyClaim::class); }
}
