<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class FeeRefund extends Model
{
    protected $fillable = [
        'institution_id', 'fee_payment_id', 'student_profile_id', 'refund_number', 'amount', 'reason',
        'status', 'requested_by', 'approved_by', 'approved_at', 'rejection_reason', 'refund_method',
        'transaction_reference', 'processed_at', 'processed_by',
    ];

    protected $casts = ['amount' => 'decimal:2', 'approved_at' => 'datetime', 'processed_at' => 'datetime'];

    public function payment(): BelongsTo { return $this->belongsTo(FeePayment::class, 'fee_payment_id'); }
    public function studentProfile(): BelongsTo { return $this->belongsTo(StudentProfile::class); }
    public function requester(): BelongsTo { return $this->belongsTo(User::class, 'requested_by'); }
    public function approver(): BelongsTo { return $this->belongsTo(User::class, 'approved_by'); }
    public function processor(): BelongsTo { return $this->belongsTo(User::class, 'processed_by'); }
}
