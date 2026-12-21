<?php

namespace App\Listeners;

use App\Events\AdmissionNotificationEvent;
use App\Events\DomainNotificationRequested;
use App\Models\User;
use Illuminate\Support\Facades\Event;

class AdmissionNotificationListener
{
    private array $templateMap = [
        'submitted' => 'admission.submitted',
        'verified' => 'admission.verified',
        'status_changed' => 'admission.status_changed',
        'decision' => 'admission.decision',
    ];

    public function handle(AdmissionNotificationEvent $event): void
    {
        $templateKey = $event->type ? ($this->templateMap[$event->type] ?? null) : null;
        if (! $templateKey) {
            return;
        }

        $options = array_merge([
            'dedupe_key' => 'admission:' . $event->type . ':' . ($event->options['application_number'] ?? 'unknown'),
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
