<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ExternalPersonProfile extends Model
{
    protected $fillable = ['institution_id', 'user_id', 'person_type', 'name', 'contact_email', 'phone', 'designation', 'organisation', 'department', 'expertise', 'qualification', 'city', 'state', 'country', 'sensitive_details', 'is_active'];
    protected $hidden = ['sensitive_details', 'contact_email'];
    protected $appends = ['email'];
    protected $casts = ['sensitive_details' => 'encrypted:array', 'is_active' => 'boolean'];

    public function user(): BelongsTo { return $this->belongsTo(User::class); }
    public function getEmailAttribute(): ?string { return $this->user?->email ?? $this->contact_email; }
    public function invitations(): HasMany { return $this->hasMany(ExternalPersonInvitation::class, 'external_person_id'); }
}
