<?php

namespace App\Jobs;

use App\Mail\InstitutionBrandedNotificationMail;
use App\Models\Institution;
use App\Models\NotificationDelivery;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;

class DeliverEmailNotificationJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;

    public bool $syncFallback = false;

    public function __construct(
        public readonly int $deliveryId,
        bool $syncFallback = false,
    ) {
        $this->syncFallback = $syncFallback;
        $this->tries = max(1, (int) config('notifications.max_attempts', 3));
    }

    /**
     * @return array<int, int>
     */
    public function backoff(): array
    {
        return config('notifications.retry_backoff_seconds', [60, 300, 900]);
    }

    public function handle(): void
    {
        $delivery = NotificationDelivery::find($this->deliveryId);
        if (! $delivery || $delivery->channel !== 'email' || $delivery->status === 'sent' || $delivery->status === 'skipped') {
            return;
        }

        if (! $delivery->to_email || ! filter_var($delivery->to_email, FILTER_VALIDATE_EMAIL)) {
            $delivery->update([
                'status' => 'failed',
                'attempts' => $delivery->attempts + 1,
                'last_attempted_at' => now(),
                'next_retry_at' => null,
                'error_message' => 'Recipient email address is missing or invalid.',
            ]);

            return;
        }

        $institution = Institution::find($delivery->institution_id);
        $context = is_array($delivery->context) ? $delivery->context : [];

        $subjectLine = $delivery->subject ?: ($context['title'] ?? 'Notification');
        $titleText = (string) ($context['title'] ?? $subjectLine);
        $bodyText = (string) ($delivery->body ?? ($context['body'] ?? ''));

        $frontendBase = rtrim((string) config('app.frontend_url', 'http://localhost:5173'), '/');
        $actionPath = isset($context['action_url']) && is_string($context['action_url']) ? $context['action_url'] : null;
        $actionUrl = null;
        if ($actionPath) {
            $actionUrl = str_starts_with($actionPath, 'http://') || str_starts_with($actionPath, 'https://')
                ? $actionPath
                : $frontendBase.'/'.ltrim($actionPath, '/');
        }

        $attempts = $delivery->attempts + 1;
        $maxAttempts = max(1, (int) ($delivery->max_attempts ?: config('notifications.max_attempts', 3)));
        $provider = (string) ($delivery->provider ?: config('mail.default', 'log'));

        try {
            Mail::to($delivery->to_email)->send(new InstitutionBrandedNotificationMail(
                subjectLine: $subjectLine,
                titleText: $titleText,
                bodyText: $bodyText,
                institutionName: $institution?->name ?? 'OolaEdNerve',
                institutionCode: $institution?->code,
                institutionEmail: $institution?->email,
                institutionWebsite: $institution?->website,
                actionUrl: $actionUrl,
                actionLabel: isset($context['action_label']) ? (string) $context['action_label'] : null,
            ));

            $delivery->update([
                'status' => 'sent',
                'provider' => $provider,
                'attempts' => $attempts,
                'last_attempted_at' => now(),
                'next_retry_at' => null,
                'sent_at' => now(),
                'error_message' => null,
            ]);
        } catch (\Throwable $exception) {
            $hasRemainingQueueAttempts = ! $this->syncFallback && $attempts < $maxAttempts;
            $backoff = $this->backoff();
            $delaySeconds = $backoff[min($attempts - 1, count($backoff) - 1)] ?? 60;

            $delivery->update([
                'status' => 'failed',
                'provider' => $provider,
                'attempts' => $attempts,
                'last_attempted_at' => now(),
                'next_retry_at' => $attempts < $maxAttempts ? now()->addSeconds($delaySeconds) : null,
                'error_message' => Str::limit($this->sanitizeError($exception->getMessage()), 500),
            ]);

            report($exception);

            if ($hasRemainingQueueAttempts && $this->job !== null) {
                throw $exception;
            }
        }
    }

    private function sanitizeError(string $message): string
    {
        return preg_replace('/(password|token|secret|key|authorization)\s*[:=]\s*\S+/i', '$1=[REDACTED]', $message)
            ?: 'Email delivery failed.';
    }
}
