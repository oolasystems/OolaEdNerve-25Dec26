<?php

namespace App\Events;

use App\Models\User;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

/**
 * Academic notification events: syllabus submission, approval, rejection,
 * and publication.
 */
class AcademicNotificationEvent
{
    use Dispatchable, SerializesModels;

    public function __construct(
        public readonly string $type, // syllabus_submitted, syllabus_approved, syllabus_rejected, syllabus_published
        public readonly ?User $recipient = null,
        public readonly ?int $institutionId = null,
        public readonly array $variables = [],
        public readonly array $options = [],
        public readonly ?string $permissionCode = null,
    ) {}
}
