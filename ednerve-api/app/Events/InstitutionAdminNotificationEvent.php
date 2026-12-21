<?php

namespace App\Events;

use App\Models\User;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

/**
 * Institution Administration notification events: user account activation
 * and role assignment.
 */
class InstitutionAdminNotificationEvent
{
    use Dispatchable, SerializesModels;

    public function __construct(
        public readonly string $type, // account_activated, role_assigned
        public readonly ?User $recipient = null,
        public readonly ?int $institutionId = null,
        public readonly array $variables = [],
        public readonly array $options = [],
        public readonly ?string $permissionCode = null,
    ) {}
}
