<?php

namespace App\Listeners;

use App\Events\DomainNotificationRequested;
use App\Events\TimetableAttendanceNotificationEvent;
use Illuminate\Support\Facades\Event;

class TimetableAttendanceNotificationListener
{
    private array $templateMap = [
        'timetable_changed' => 'timetable.changed',
        'attendance_alert' => 'attendance.alert',
    ];

    public function handle(TimetableAttendanceNotificationEvent $event): void
    {
        $templateKey = $event->type ? ($this->templateMap[$event->type] ?? null) : null;
        if (! $templateKey) {
            return;
        }

        $options = array_merge([
            'dedupe_key' => 'timetable_attendance:' . $event->type . ':' . ($event->options['programme_id'] ?? 'unknown') . ':' . ($event->options['user_id'] ?? 'all'),
        ], $event->options);

        Event::dispatch(new DomainNotificationRequested(
            templateKey: $templateKey,
            institutionId: $event->institutionId,
            recipients: $event->recipient ? [$event->recipient] : [],
            variables: $event->variables,
            options: $options,
            permissionCode: $event->permissionCode,
        ));
    }
}
