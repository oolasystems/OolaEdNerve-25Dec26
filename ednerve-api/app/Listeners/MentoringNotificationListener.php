<?php

namespace App\Listeners;

use App\Events\DomainNotificationRequested;
use App\Events\MentoringNotificationEvent;
use Illuminate\Support\Facades\Event;

class MentoringNotificationListener
{
    private array $templateMap = [
        'meeting_reminder' => 'mentoring.meeting_reminder',
        'follow_up' => 'mentoring.follow_up',
        'intervention' => 'mentoring.intervention',
    ];

    public function handle(MentoringNotificationEvent $event): void
    {
        $templateKey = $event->type ? ($this->templateMap[$event->type] ?? null) : null;
        if (! $templateKey) {
            return;
        }

        $options = array_merge([
            'dedupe_key' => 'mentoring:' . $event->type . ':' . ($event->options['meeting_id'] ?? $event->options['follow_up_id'] ?? $event->options['intervention_id'] ?? 'unknown'),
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
