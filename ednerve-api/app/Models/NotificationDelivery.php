<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class NotificationDelivery extends Model
{
    protected $fillable = [
        'institution_id',
        'notification_id',
        'user_id',
        'channel',
        'status',
        'dedupe_key',
        'template_key',
        'category',
        'to_email',
        'subject',
        'body',
        'context',
        'provider',
        'error_message',
        'attempts',
        'max_attempts',
        'last_attempted_at',
        'next_retry_at',
        'sent_at',
    ];

    protected function casts(): array
    {
        return [
            'context' => 'array',
            'attempts' => 'integer',
            'max_attempts' => 'integer',
            'last_attempted_at' => 'datetime',
            'next_retry_at' => 'datetime',
            'sent_at' => 'datetime',
        ];
    }

    public function institution(): BelongsTo
    {
        return $this->belongsTo(Institution::class);
    }

    public function notification(): BelongsTo
    {
        return $this->belongsTo(Notification::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
