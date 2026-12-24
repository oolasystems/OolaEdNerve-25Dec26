<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ExternalExaminer extends Model
{
    protected $fillable = ['institution_id','external_person_id','examiner_type','name','phone','designation','organisation','department','expertise','qualification','city','state','country','bank_details','is_active','notes'];
    protected $casts = ['bank_details' => 'encrypted:array', 'is_active' => 'boolean'];
    protected $appends = ['email'];
    public function externalPerson(): BelongsTo { return $this->belongsTo(ExternalPersonProfile::class, 'external_person_id'); }
    public function getEmailAttribute(): ?string { return $this->externalPerson?->user?->email ?? $this->externalPerson?->contact_email; }
    public function assignments(): HasMany { return $this->hasMany(ExternalExaminerAssignment::class, 'examiner_id'); }
}
