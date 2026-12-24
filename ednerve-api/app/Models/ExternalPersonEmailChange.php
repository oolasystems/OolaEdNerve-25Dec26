<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ExternalPersonEmailChange extends Model
{
    protected $fillable = [
        'institution_id', 'external_person_id', 'user_id', 'old_email', 'new_email',
        'requested_by', 'token_hash', 'expires_at', 'verified_at', 'superseded_at', 'expired_at',
    ];

    protected function casts(): array
    {
        return [
            'expires_at' => 'datetime',
            'verified_at' => 'datetime',
            'superseded_at' => 'datetime',
            'expired_at' => 'datetime',
        ];
    }

    public function person(): BelongsTo { return $this->belongsTo(ExternalPersonProfile::class, 'external_person_id'); }
    public function user(): BelongsTo { return $this->belongsTo(User::class); }
    public function requester(): BelongsTo { return $this->belongsTo(User::class, 'requested_by'); }
}
