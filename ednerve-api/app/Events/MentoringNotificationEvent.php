<?php

namespace App\Events;

use App\Models\User;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

/**
 * Student Mentoring notification events: meeting reminders, follow-ups and
 * intervention alerts.
 */
class MentoringNotificationEvent
{
    use Dispatchable, SerializesModels;

    public function __construct(
        public readonly string $type, // meeting_reminder, follow_up, intervention
        public readonly ?User $recipient = null,
        public readonly ?int $institutionId = null,
        public readonly array $variables = [],
        public readonly array $options = [],
        public readonly ?string $permissionCode = null,
    ) {}
}
