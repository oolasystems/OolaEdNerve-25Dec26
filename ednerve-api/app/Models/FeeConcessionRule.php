<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class FeeConcessionRule extends Model
{
    protected $fillable = ['institution_id','code','name','calculation_type','value','maximum_amount','fee_head_id','programme_id','status','eligibility_notes'];
    protected $casts = ['value'=>'decimal:2','maximum_amount'=>'decimal:2'];
    public function feeHead(){ return $this->belongsTo(FeeHead::class); }
    public function programme(){ return $this->belongsTo(Programme::class); }
}
