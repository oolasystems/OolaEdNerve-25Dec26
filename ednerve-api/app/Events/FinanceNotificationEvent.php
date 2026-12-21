<?php

namespace App\Events;

use App\Models\User;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

/**
 * Finance notification events: fee allocation and payment/receipt events.
 */
class FinanceNotificationEvent
{
    use Dispatchable, SerializesModels;

    public function __construct(
        public readonly string $type, // fee_allocated, payment_received, receipt_issued
        public readonly ?User $recipient = null,
        public readonly ?int $institutionId = null,
        public readonly array $variables = [],
        public readonly array $options = [],
        public readonly ?string $permissionCode = null,
    ) {}
}
