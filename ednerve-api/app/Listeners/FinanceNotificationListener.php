<?php

namespace App\Listeners;

use App\Events\DomainNotificationRequested;
use App\Events\FinanceNotificationEvent;
use Illuminate\Support\Facades\Event;

class FinanceNotificationListener
{
    private array $templateMap = [
        'fee_allocated' => 'finance.fee_allocated',
        'payment_received' => 'finance.payment_received',
        'receipt_issued' => 'finance.receipt_issued',
    ];

    public function handle(FinanceNotificationEvent $event): void
    {
        $templateKey = $event->type ? ($this->templateMap[$event->type] ?? null) : null;
        if (! $templateKey) {
            return;
        }

        $options = array_merge([
            'dedupe_key' => 'finance:' . $event->type . ':' . ($event->options['receipt_number'] ?? $event->options['fee_allocation_id'] ?? 'unknown'),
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
