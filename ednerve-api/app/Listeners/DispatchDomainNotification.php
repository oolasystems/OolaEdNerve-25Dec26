<?php

namespace App\Listeners;

use App\Events\DomainNotificationRequested;
use App\Services\NotificationService;

class DispatchDomainNotification
{
    public function __construct(
        private readonly NotificationService $notifications,
    ) {}

    public function handle(DomainNotificationRequested $event): void
    {
        if ($event->recipients !== []) {
            $this->notifications->sendToUsers(
                $event->recipients,
                $event->templateKey,
                $event->variables,
                $event->options,
            );
        }

        if ($event->institutionId !== null && $event->permissionCode !== null) {
            $this->notifications->sendToInstitutionPermissionHolders(
                $event->institutionId,
                $event->permissionCode,
                $event->templateKey,
                $event->variables,
                $event->options,
            );
        }

        // Domain-event emails addressed directly to applicants are intentionally
        // not sent. Applicant transactional email is limited to the dedicated
        // verification and ERP account-activation flows. Institution staff still
        // receive configured notifications through recipients/permissionCode.

    }
}
