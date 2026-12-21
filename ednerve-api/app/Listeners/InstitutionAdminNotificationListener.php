<?php

namespace App\Listeners;

use App\Events\DomainNotificationRequested;
use App\Events\InstitutionAdminNotificationEvent;
use Illuminate\Support\Facades\Event;

class InstitutionAdminNotificationListener
{
    private array $templateMap = [
        'account_activated' => 'institution.account_activated',
        'role_assigned' => 'institution.role_assigned',
    ];

    public function handle(InstitutionAdminNotificationEvent $event): void
    {
        $templateKey = $event->type ? ($this->templateMap[$event->type] ?? null) : null;
        if (! $templateKey) {
            return;
        }

        $options = array_merge([
            'dedupe_key' => 'institution:' . $event->type . ':' . ($event->options['user_email'] ?? $event->options['user_id'] ?? 'unknown'),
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
