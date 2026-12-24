<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ExternalExaminerAssignment extends Model
{
    protected $fillable = ['institution_id','examiner_id','exam_id','assessment_type','title','programme','department','scheduled_date','start_time','end_time','venue','candidate_count','status','invited_at','responded_at','response_note','proposed_date','proposed_start_time','proposed_end_time','finalised_at','honorarium','ta_amount','da_amount','other_expenses','claim_status','invoice_reference','claim_submitted_at','paid_at','payment_reference','remarks','created_by','approved_by'];
    protected $casts = ['scheduled_date' => 'date','claim_submitted_at' => 'date','paid_at' => 'date','invited_at' => 'datetime','responded_at' => 'datetime','proposed_date' => 'date','finalised_at' => 'datetime','honorarium' => 'decimal:2','ta_amount' => 'decimal:2','da_amount' => 'decimal:2','other_expenses' => 'decimal:2'];
    public function getClaimTotalAttribute(): string { return number_format((float) $this->honorarium + (float) $this->ta_amount + (float) $this->da_amount + (float) $this->other_expenses, 2, '.', ''); }
    public function examiner(): BelongsTo { return $this->belongsTo(ExternalExaminer::class, 'examiner_id'); }
    public function exam(): BelongsTo { return $this->belongsTo(Exam::class); }
}
