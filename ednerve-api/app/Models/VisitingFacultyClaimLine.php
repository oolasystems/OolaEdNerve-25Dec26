<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class VisitingFacultyClaimLine extends Model
{
    protected $fillable = [
        'institution_id', 'claim_id', 'line_type', 'description',
        'quantity', 'rate', 'amount', 'effective_date',
        'subject_allocation_id', 'workload_id',
    ];
    protected $casts = [
        'quantity' => 'integer',
        'rate' => 'decimal:2',
        'amount' => 'decimal:2',
        'effective_date' => 'date',
    ];

    public function institution(): BelongsTo { return $this->belongsTo(Institution::class); }
    public function claim(): BelongsTo { return $this->belongsTo(VisitingFacultyClaim::class); }
    public function subjectAllocation(): BelongsTo { return $this->belongsTo(VisitingFacultySubjectAllocation::class); }
    public function workload(): BelongsTo { return $this->belongsTo(VisitingFacultyWorkload::class); }
}
