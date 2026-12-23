<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ExternalExaminer extends Model
{
    protected $fillable = ['institution_id','examiner_type','name','email','phone','designation','organisation','department','expertise','qualification','city','state','country','bank_details','is_active','notes'];
    protected $casts = ['bank_details' => 'encrypted:array', 'is_active' => 'boolean'];
    public function assignments(): HasMany { return $this->hasMany(ExternalExaminerAssignment::class, 'examiner_id'); }
}
