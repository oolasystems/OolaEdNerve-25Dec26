<?php

namespace App\Listeners;

use App\Events\AcademicNotificationEvent;
use App\Events\DomainNotificationRequested;
use App\Models\User;
use Illuminate\Support\Facades\Event;

class AcademicNotificationListener
{
    private array $templateMap = [
        'syllabus_submitted' => 'academic.syllabus.submitted',
        'syllabus_approved' => 'academic.syllabus.approved',
        'syllabus_rejected' => 'academic.syllabus.rejected',
        'syllabus_published' => 'academic.syllabus.published',
    ];

    public function handle(AcademicNotificationEvent $event): void
    {
        $templateKey = $event->type ? ($this->templateMap[$event->type] ?? null) : null;
        if (! $templateKey) {
            return;
        }

        $options = array_merge([
            'dedupe_key' => 'academic:' . $event->type . ':' . ($event->options['subject_code'] ?? 'unknown') . ':' . ($event->options['version'] ?? 'v1'),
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
