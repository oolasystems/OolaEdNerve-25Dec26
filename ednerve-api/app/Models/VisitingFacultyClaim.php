<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class VisitingFacultyClaim extends Model
{
    protected $fillable = [
        'institution_id', 'appointment_id', 'claim_type',
        'period_from', 'period_to', 'total_hours', 'total_amount',
        'tds_deduction', 'net_amount', 'status',
        'submitted_by', 'verified_by', 'approved_by', 'finance_handoff_id',
        'submission_note', 'verification_note', 'approval_note',
    ];
    protected $casts = [
        'total_hours' => 'integer',
        'total_amount' => 'decimal:2',
        'tds_deduction' => 'decimal:2',
        'net_amount' => 'decimal:2',
        'period_from' => 'date',
        'period_to' => 'date',
    ];

    public function institution(): BelongsTo { return $this->belongsTo(Institution::class); }
    public function appointment(): BelongsTo { return $this->belongsTo(VisitingFacultyAppointment::class); }
    public function submitter(): BelongsTo { return $this->belongsTo(User::class, 'submitted_by'); }
    public function verifier(): BelongsTo { return $this->belongsTo(User::class, 'verified_by'); }
    public function approver(): BelongsTo { return $this->belongsTo(User::class, 'approved_by'); }
    public function financeHandoff(): BelongsTo { return $this->belongsTo(\App\Models\ExternalExaminerFinanceHandoff::class, 'finance_handoff_id'); }
    public function claimLines(): HasMany { return $this->hasMany(VisitingFacultyClaimLine::class); }
}
