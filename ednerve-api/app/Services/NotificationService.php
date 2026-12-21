<?php

namespace App\Services;

use App\Jobs\DeliverEmailNotificationJob;
use App\Models\Institution;
use App\Models\Notification;
use App\Models\NotificationDelivery;
use App\Models\NotificationPreference;
use App\Models\NotificationTemplate;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class NotificationService
{
    private const FORBIDDEN_KEYS = [
        'password',
        'password_confirmation',
        'token',
        'secret',
        'api_key',
        'authorization',
        'otp',
        'mfa_secret',
        'signature',
        'private_key',
        'dob',
        'date_of_birth',
    ];

    /**
     * Dispatch a notification to a single User (institution user or platform admin).
     * Never throws into the caller workflow.
     *
     * @param  array<string, mixed>  $variables
     * @param  array<string, mixed>  $options
     */
    public function sendToUser(
        User $recipient,
        string $templateKey,
        array $variables = [],
        array $options = [],
    ): void {
        try {
            if ($recipient->status !== 'active') {
                return;
            }

            if (isset($options['institution_id']) && (int) $recipient->institution_id !== (int) $options['institution_id']) {
                return;
            }

            $institutionId = $recipient->institution_id !== null ? (int) $recipient->institution_id : null;
            $institution = $institutionId ? Institution::find($institutionId) : null;
            if ($institutionId && (! $institution || $institution->status !== 'active')) {
                return;
            }

            $resolved = $this->resolveTemplate($institutionId, $templateKey);
            if (! $resolved) {
                return;
            }

            $category = $resolved['category'];
            $safeVars = $this->sanitizePayload($variables);
            $mergedVars = array_merge([
                'recipient_name' => $recipient->name,
                'institution_name' => $institution?->name ?? 'OolaEdNerve Platform',
                'institution_code' => $institution?->code ?? 'PLATFORM',
                'institution_email' => $institution?->email ?? '',
                'institution_website' => $institution?->website ?? '',
            ], $safeVars);

            $subject = $this->interpolate($resolved['subject'], $mergedVars);
            $title = $this->interpolate($resolved['title'], $mergedVars);
            $body = $this->interpolate($resolved['body'], $mergedVars);

            $actionUrl = isset($options['action_url']) && is_string($options['action_url'])
                ? $options['action_url']
                : null;
            $actionLabel = isset($options['action_label']) && is_string($options['action_label'])
                ? $options['action_label']
                : null;
            $dedupeBase = isset($options['dedupe_key']) && is_string($options['dedupe_key']) && $options['dedupe_key'] !== ''
                ? $options['dedupe_key']
                : null;
            $metadata = $this->sanitizePayload(is_array($options['metadata'] ?? null) ? $options['metadata'] : []);

            $templateChannel = $resolved['channel'];
            $wantsInApp = in_array($templateChannel, ['in_app', 'both'], true);
            // Student-facing operational updates stay in the in-app notification centre.
            // Their only transactional emails are applicant email verification and
            // the separate ERP account-activation message.
            $wantsEmail = in_array($templateChannel, ['email', 'both'], true)
                && $institutionId !== null
                && ! $recipient->hasRole('student');

            $preferences = $this->preferencesForUser($recipient, $category);
            $inAppAllowed = $wantsInApp && ($preferences['in_app'] ?? true);
            $emailAllowed = $wantsEmail && ($preferences['email'] ?? true);

            $createdInApp = null;

            if ($wantsInApp) {
                $inAppDedupe = $dedupeBase ? "{$dedupeBase}:u{$recipient->id}:in_app" : null;
                if ($inAppDedupe && $this->isDuplicateDelivery($institutionId, 'in_app', $inAppDedupe)) {
                    // Already recorded for this dedupe key.
                } elseif (! $resolved['is_active']) {
                    if ($institutionId !== null) {
                        $this->recordSkipped($institutionId, $recipient->id, 'in_app', $templateKey, $category, $inAppDedupe, null, $subject, 'Notification template is inactive for this institution.');
                    }
                } elseif (! $inAppAllowed) {
                    if ($institutionId !== null) {
                        $this->recordSkipped($institutionId, $recipient->id, 'in_app', $templateKey, $category, $inAppDedupe, null, $subject, 'Disabled by user notification preference.');
                    }
                } else {
                    $createdInApp = Notification::create([
                        'id' => (string) Str::uuid(),
                        'institution_id' => $institutionId,
                        'notifiable_type' => User::class,
                        'notifiable_id' => $recipient->id,
                        'type' => $templateKey,
                        'data' => [
                            'category' => $category,
                            'template_key' => $templateKey,
                            'title' => $title,
                            'body' => $body,
                            'action_url' => $actionUrl,
                            'action_label' => $actionLabel,
                            'metadata' => $metadata,
                        ],
                    ]);

                    if ($institutionId !== null) {
                        NotificationDelivery::create([
                            'institution_id' => $institutionId,
                            'notification_id' => $createdInApp->id,
                            'user_id' => $recipient->id,
                            'channel' => 'in_app',
                            'status' => 'sent',
                            'dedupe_key' => $inAppDedupe,
                            'template_key' => $templateKey,
                            'category' => $category,
                            'subject' => Str::limit($title, 255, ''),
                            'body' => $body,
                            'context' => array_filter([
                                'title' => $title,
                                'action_url' => $actionUrl,
                                'action_label' => $actionLabel,
                            ]),
                            'provider' => 'database',
                            'attempts' => 1,
                            'max_attempts' => 1,
                            'last_attempted_at' => now(),
                            'sent_at' => now(),
                        ]);
                    }
                }
            }

            if ($wantsEmail && $institutionId !== null) {
                $emailDedupe = $dedupeBase ? "{$dedupeBase}:u{$recipient->id}:email" : null;
                if ($emailDedupe && $this->isDuplicateDelivery($institutionId, 'email', $emailDedupe)) {
                    return;
                }

                if (! $resolved['is_active']) {
                    $this->recordSkipped($institutionId, $recipient->id, 'email', $templateKey, $category, $emailDedupe, $recipient->email, $subject, 'Notification template is inactive for this institution.');

                    return;
                }

                if (! $emailAllowed) {
                    $this->recordSkipped($institutionId, $recipient->id, 'email', $templateKey, $category, $emailDedupe, $recipient->email, $subject, 'Disabled by user notification preference.');

                    return;
                }

                $delivery = NotificationDelivery::create([
                    'institution_id' => $institutionId,
                    'notification_id' => $createdInApp?->id,
                    'user_id' => $recipient->id,
                    'channel' => 'email',
                    'status' => 'pending',
                    'dedupe_key' => $emailDedupe,
                    'template_key' => $templateKey,
                    'category' => $category,
                    'to_email' => $recipient->email,
                    'subject' => Str::limit($subject, 255, ''),
                    'body' => $body,
                    'context' => array_filter([
                        'title' => $title,
                        'action_url' => $actionUrl,
                        'action_label' => $actionLabel,
                    ]),
                    'provider' => (string) config('mail.default', 'log'),
                    'attempts' => 0,
                    'max_attempts' => max(1, (int) config('notifications.max_attempts', 3)),
                ]);

                $this->dispatchEmailJob($delivery);
            }
        } catch (\Throwable $exception) {
            report($exception);
        }
    }

    /**
     * Dispatch a notification to multiple Users (deduped by user id).
     *
     * @param  iterable<User>  $recipients
     * @param  array<string, mixed>  $variables
     * @param  array<string, mixed>  $options
     */
    public function sendToUsers(
        iterable $recipients,
        string $templateKey,
        array $variables = [],
        array $options = [],
    ): void {
        $seen = [];
        $excluded = array_map('intval', $options['exclude_user_ids'] ?? []);

        foreach ($recipients as $recipient) {
            if (! $recipient instanceof User) {
                continue;
            }
            if (isset($seen[$recipient->id]) || in_array((int) $recipient->id, $excluded, true)) {
                continue;
            }
            $seen[$recipient->id] = true;
            $this->sendToUser($recipient, $templateKey, $variables, $options);
        }
    }

    /**
     * Notify all active institution users holding a given permission (or institution_admin).
     *
     * @param  array<string, mixed>  $variables
     * @param  array<string, mixed>  $options
     */
    public function sendToInstitutionPermissionHolders(
        int $institutionId,
        string $permissionCode,
        string $templateKey,
        array $variables = [],
        array $options = [],
    ): void {
        try {
            $users = $this->usersWithPermission($institutionId, $permissionCode);
            $options['institution_id'] = $institutionId;
            $this->sendToUsers($users, $templateKey, $variables, $options);
        } catch (\Throwable $exception) {
            report($exception);
        }
    }

    /**
     * Send a branded institution email to an external/applicant recipient without a User record.
     *
     * @param  array<string, mixed>  $variables
     * @param  array<string, mixed>  $options
     */
    public function sendToEmail(
        int $institutionId,
        string $email,
        string $recipientName,
        string $templateKey,
        array $variables = [],
        array $options = [],
    ): void {
        try {
            $email = strtolower(trim($email));
            if ($email === '' || ! filter_var($email, FILTER_VALIDATE_EMAIL)) {
                return;
            }

            $institution = Institution::find($institutionId);
            if (! $institution || $institution->status !== 'active') {
                return;
            }

            $resolved = $this->resolveTemplate($institutionId, $templateKey);
            if (! $resolved) {
                return;
            }

            if ($resolved['channel'] === 'in_app') {
                return;
            }

            $category = $resolved['category'];
            $safeVars = $this->sanitizePayload($variables);
            $mergedVars = array_merge([
                'recipient_name' => $recipientName ?: 'Applicant',
                'institution_name' => $institution->name,
                'institution_code' => $institution->code,
                'institution_email' => $institution->email ?? '',
                'institution_website' => $institution->website ?? '',
            ], $safeVars);

            $subject = $this->interpolate($resolved['subject'], $mergedVars);
            $title = $this->interpolate($resolved['title'], $mergedVars);
            $body = $this->interpolate($resolved['body'], $mergedVars);

            $dedupeBase = isset($options['dedupe_key']) && is_string($options['dedupe_key']) && $options['dedupe_key'] !== ''
                ? $options['dedupe_key']
                : null;
            $emailDedupe = $dedupeBase ? "{$dedupeBase}:email:".sha1($email) : null;

            if ($emailDedupe && $this->isDuplicateDelivery($institutionId, 'email', $emailDedupe)) {
                return;
            }

            if (! $resolved['is_active']) {
                $this->recordSkipped($institutionId, null, 'email', $templateKey, $category, $emailDedupe, $email, $subject, 'Notification template is inactive for this institution.');

                return;
            }

            $actionUrl = isset($options['action_url']) && is_string($options['action_url']) ? $options['action_url'] : null;
            $actionLabel = isset($options['action_label']) && is_string($options['action_label']) ? $options['action_label'] : null;

            $delivery = NotificationDelivery::create([
                'institution_id' => $institutionId,
                'notification_id' => null,
                'user_id' => null,
                'channel' => 'email',
                'status' => 'pending',
                'dedupe_key' => $emailDedupe,
                'template_key' => $templateKey,
                'category' => $category,
                'to_email' => $email,
                'subject' => Str::limit($subject, 255, ''),
                'body' => $body,
                'context' => array_filter([
                    'title' => $title,
                    'action_url' => $actionUrl,
                    'action_label' => $actionLabel,
                ]),
                'provider' => (string) config('mail.default', 'log'),
                'attempts' => 0,
                'max_attempts' => max(1, (int) config('notifications.max_attempts', 3)),
            ]);

            $this->dispatchEmailJob($delivery);
        } catch (\Throwable $exception) {
            report($exception);
        }
    }

    /**
     * Re-attempt a failed or pending email delivery synchronously so the operator receives immediate status.
     */
    public function retryDelivery(NotificationDelivery $delivery): NotificationDelivery
    {
        $delivery->update([
            'status' => 'pending',
            'next_retry_at' => null,
            'max_attempts' => max((int) $delivery->max_attempts, (int) $delivery->attempts + 1),
        ]);

        DeliverEmailNotificationJob::dispatchSync($delivery->id, true);

        return $delivery->fresh();
    }

    /**
     * @return Collection<int, User>
     */
    public function usersWithPermission(int $institutionId, string $permissionCode): Collection
    {
        $userIds = DB::table('users as u')
            ->join('user_role_assignments as ura', function ($join) use ($institutionId) {
                $join->on('ura.user_id', '=', 'u.id')
                    ->where('ura.institution_id', '=', $institutionId)
                    ->where('ura.status', '=', 'active')
                    ->where(fn ($q) => $q->whereNull('ura.starts_at')->orWhereDate('ura.starts_at', '<=', today()))
                    ->where(fn ($q) => $q->whereNull('ura.ends_at')->orWhereDate('ura.ends_at', '>=', today()));
            })
            ->join('roles as r', function ($join) {
                $join->on('r.id', '=', 'ura.role_id')->where('r.status', '=', 'active');
            })
            ->leftJoin('role_permission as rp', 'rp.role_id', '=', 'r.id')
            ->leftJoin('permissions as p', function ($join) {
                $join->on('p.id', '=', 'rp.permission_id')->where('p.status', '=', 'active');
            })
            ->where('u.account_type', 'institution')
            ->where('u.institution_id', $institutionId)
            ->where('u.status', 'active')
            ->where(function ($query) use ($permissionCode) {
                $query->where('r.code', 'institution_admin')
                    ->orWhere('p.code', $permissionCode);
            })
            ->distinct()
            ->pluck('u.id');

        if ($userIds->isEmpty()) {
            return collect();
        }

        return User::where('institution_id', $institutionId)
            ->whereIn('id', $userIds->all())
            ->where('status', 'active')
            ->get();
    }

    /**
     * @return array{key:string, category:string, name:string, channel:string, subject:string, title:string, body:string, is_active:bool}|null
     */
    public function resolveTemplate(?int $institutionId, string $templateKey): ?array
    {
        $default = NotificationCatalog::findDefaultTemplate($templateKey);

        if ($institutionId !== null) {
            $custom = NotificationTemplate::where('institution_id', $institutionId)
                ->where('key', $templateKey)
                ->first();

            if ($custom) {
                return [
                    'key' => $custom->key,
                    'category' => $custom->category ?: ($default['category'] ?? 'administration'),
                    'name' => $custom->name,
                    'channel' => $custom->channel ?: ($default['channel'] ?? 'both'),
                    'subject' => $custom->subject ?: ($default['subject'] ?? $custom->title ?? $custom->name),
                    'title' => $custom->title ?: ($default['title'] ?? $custom->name),
                    'body' => $custom->body ?: ($default['body'] ?? ''),
                    'is_active' => (bool) $custom->is_active,
                ];
            }
        }

        if (! $default) {
            return null;
        }

        return [
            ...$default,
            'is_active' => true,
        ];
    }

    /**
     * @return array{in_app:bool, email:bool}
     */
    public function preferencesForUser(User $user, string $category): array
    {
        if ($user->institution_id === null) {
            return ['in_app' => true, 'email' => false];
        }

        $pref = NotificationPreference::where('institution_id', $user->institution_id)
            ->where('user_id', $user->id)
            ->where('category', $category)
            ->first();

        if (! $pref || ! is_array($pref->channels)) {
            return ['in_app' => true, 'email' => true];
        }

        return [
            'in_app' => array_key_exists('in_app', $pref->channels) ? (bool) $pref->channels['in_app'] : true,
            'email' => array_key_exists('email', $pref->channels) ? (bool) $pref->channels['email'] : true,
        ];
    }

    private function dispatchEmailJob(NotificationDelivery $delivery): void
    {
        $mode = (string) config('notifications.dispatch_mode', 'auto');
        $queueEnabled = (bool) config('notifications.queue_enabled', false);
        $queueDriver = (string) config('queue.default', 'sync');

        $shouldQueue = $mode === 'queue'
            || ($mode === 'auto' && $queueEnabled && $queueDriver !== 'sync');

        if ($shouldQueue) {
            try {
                DeliverEmailNotificationJob::dispatch($delivery->id, false)
                    ->onQueue((string) config('notifications.queue_name', 'default'));

                return;
            } catch (\Throwable $exception) {
                report($exception);
            }
        }

        DeliverEmailNotificationJob::dispatchSync($delivery->id, true);
    }

    private function isDuplicateDelivery(?int $institutionId, string $channel, string $dedupeKey): bool
    {
        if ($institutionId === null) {
            return false;
        }

        return NotificationDelivery::where('institution_id', $institutionId)
            ->where('channel', $channel)
            ->where('dedupe_key', $dedupeKey)
            ->whereIn('status', ['pending', 'sent'])
            ->exists();
    }

    private function recordSkipped(
        int $institutionId,
        ?int $userId,
        string $channel,
        string $templateKey,
        string $category,
        ?string $dedupeKey,
        ?string $toEmail,
        string $subject,
        string $reason,
    ): void {
        NotificationDelivery::create([
            'institution_id' => $institutionId,
            'notification_id' => null,
            'user_id' => $userId,
            'channel' => $channel,
            'status' => 'skipped',
            'dedupe_key' => $dedupeKey,
            'template_key' => $templateKey,
            'category' => $category,
            'to_email' => $toEmail,
            'subject' => Str::limit($subject, 255, ''),
            'provider' => $channel === 'email' ? (string) config('mail.default', 'log') : 'database',
            'error_message' => $reason,
            'attempts' => 0,
            'max_attempts' => 0,
        ]);
    }

    /**
     * @param  array<string, mixed>  $variables
     */
    private function interpolate(string $template, array $variables): string
    {
        if ($template === '') {
            return '';
        }

        return preg_replace_callback('/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/', function (array $matches) use ($variables): string {
            $key = $matches[1];
            if (! array_key_exists($key, $variables)) {
                return '';
            }
            $value = $variables[$key];

            return is_scalar($value) ? (string) $value : '';
        }, $template) ?? $template;
    }

    /**
     * Strip sensitive or secret-like keys from notification payloads and logs.
     *
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function sanitizePayload(array $data): array
    {
        $clean = [];
        foreach ($data as $key => $value) {
            $normalized = strtolower((string) $key);
            if (in_array($normalized, self::FORBIDDEN_KEYS, true)) {
                continue;
            }
            if (str_contains($normalized, 'password') || str_contains($normalized, 'secret') || str_contains($normalized, 'token')) {
                continue;
            }
            if (is_array($value)) {
                $clean[$key] = $this->sanitizePayload($value);
            } elseif (is_scalar($value) || $value === null) {
                $clean[$key] = $value;
            }
        }

        return $clean;
    }
}
