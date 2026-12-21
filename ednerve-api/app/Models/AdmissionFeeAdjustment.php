<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Str;

class AdmissionFeeAdjustment extends Model
{
    protected $fillable = [
        'institution_id',
        'application_id',
        'student_profile_id',
        'original_amount',
        'adjusted_amount',
        'revised_payable_amount',
        'reason',
        'adjustment_type',
        'status',
        'proposed_by',
        'approved_by',
        'approved_at',
        'reversed_at',
        'reversed_by',
        'reversal_reason',
        'approval_reference',
        'dues_snapshot',
        'rejection_reason',
    ];

    protected $casts = [
        'original_amount' => 'decimal:2',
        'adjusted_amount' => 'decimal:2',
        'revised_payable_amount' => 'decimal:2',
        'approved_at' => 'datetime',
        'reversed_at' => 'datetime',
        'dues_snapshot' => 'array',
    ];

    public function institution(): BelongsTo
    {
        return $this->belongsTo(Institution::class);
    }

    public function application(): BelongsTo
    {
        return $this->belongsTo(Application::class);
    }

    public function studentProfile(): BelongsTo
    {
        return $this->belongsTo(StudentProfile::class);
    }

    public function proposer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'proposed_by');
    }

    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    public function reverser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reversed_by');
    }

    public function scopePending($query)
    {
        return $query->where('status', 'pending');
    }

    public function scopeApproved($query)
    {
        return $query->where('status', 'approved');
    }

    public function scopeRejected($query)
    {
        return $query->where('status', 'rejected');
    }

    public function scopeReversed($query)
    {
        return $query->where('status', 'reversed');
    }

    public function isPending(): bool
    {
        return $this->status === 'pending';
    }

    public function isApproved(): bool
    {
        return $this->status === 'approved';
    }

    public function isRejected(): bool
    {
        return $this->status === 'rejected';
    }

    public function isReversed(): bool
    {
        return $this->status === 'reversed';
    }

    public function generateApprovalReference(): string
    {
        return 'ADJ-' . strtoupper(Str::random(10));
    }
}
