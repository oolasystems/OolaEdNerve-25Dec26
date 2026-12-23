<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ExternalPersonInvitation extends Model
{
    protected $fillable = ['institution_id', 'external_person_id', 'role_code', 'token_hash', 'invited_by', 'expires_at', 'accepted_at', 'revoked_at'];
    protected $hidden = ['token_hash'];
    protected $casts = ['expires_at' => 'datetime', 'accepted_at' => 'datetime', 'revoked_at' => 'datetime'];
    public function person(): BelongsTo { return $this->belongsTo(ExternalPersonProfile::class, 'external_person_id'); }
}
