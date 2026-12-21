<?php

namespace App\Events;

use App\Models\User;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

/**
 * Generic event-driven notification payload dispatched by domain workflows.
 */
class DomainNotificationRequested
{
    use Dispatchable, SerializesModels;

    /**
     * @param  array<int, User>  $recipients
     * @param  array<string, mixed>  $variables
     * @param  array<string, mixed>  $options
     */
    public function __construct(
        public readonly string $templateKey,
        public readonly ?int $institutionId = null,
        public readonly array $recipients = [],
        public readonly ?string $permissionCode = null,
        public readonly ?string $email = null,
        public readonly ?string $recipientName = null,
        public readonly array $variables = [],
        public readonly array $options = [],
    ) {}
}
