<?php

namespace App\Events;

use App\Models\User;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

/**
 * Timetable & Attendance notification events: timetable changes and
 * attendance alerts.
 */
class TimetableAttendanceNotificationEvent
{
    use Dispatchable, SerializesModels;

    public function __construct(
        public readonly string $type, // timetable_changed, attendance_alert
        public readonly ?User $recipient = null,
        public readonly ?int $institutionId = null,
        public readonly array $variables = [],
        public readonly array $options = [],
        public readonly ?string $permissionCode = null,
    ) {}
}
