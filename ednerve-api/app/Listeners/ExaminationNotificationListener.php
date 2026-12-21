<?php

namespace App\Listeners;

use App\Events\DomainNotificationRequested;
use App\Events\ExaminationNotificationEvent;
use Illuminate\Support\Facades\Event;

class ExaminationNotificationListener
{
    private array $templateMap = [
        'duty_assigned' => 'exam.duty_assigned',
        'duty_accepted' => 'exam.duty_accepted',
        'duty_rejected' => 'exam.duty_rejected',
        'duty_replaced' => 'exam.duty_replaced',
        'roster_published' => 'exam.roster_published',
    ];

    public function handle(ExaminationNotificationEvent $event): void
    {
        $templateKey = $event->type ? ($this->templateMap[$event->type] ?? null) : null;
        if (! $templateKey) {
            return;
        }

        $options = array_merge([
            'dedupe_key' => 'exam:' . $event->type . ':' . ($event->options['exam_code'] ?? 'unknown') . ':' . ($event->options['staff_id'] ?? 'all'),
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
