<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class ExamFeeConfiguration extends Model
{
    protected $fillable = ['institution_id','fee_head_id','programme_id','academic_session_id','exam_kind_id','attempt_type','amount','status','effective_from','effective_until','notes'];
    protected $casts = ['amount'=>'decimal:2','effective_from'=>'date','effective_until'=>'date'];
    public function feeHead(){ return $this->belongsTo(FeeHead::class); }
    public function programme(){ return $this->belongsTo(Programme::class); }
    public function academicSession(){ return $this->belongsTo(AcademicSession::class); }
    public function examKind(){ return $this->belongsTo(ExamKind::class); }
}
