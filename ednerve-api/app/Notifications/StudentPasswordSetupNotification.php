<?php

namespace App\Notifications;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class StudentPasswordSetupNotification extends Notification
{
    use Queueable;

    public function __construct(
        private readonly User $user,
        private readonly string $token,
    ) {}

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $frontendUrl = rtrim(
            (string) (
                config('services.ednerve.frontend_url')
                ?: $this->user->institution?->applicant_portal_origin
            ),
            '/',
        );

        if ($frontendUrl === '') {
            throw new \RuntimeException(
                'Configure FRONTEND_URL or the institution applicant_portal_origin before sending password setup emails.'
            );
        }

        $url = $frontendUrl . '/activate-account?mode=reset&token=' . urlencode($this->token);

        return (new MailMessage)
            ->subject('Set or Reset Your OolaEdNerve Student Password')
            ->greeting('Hello ' . $this->user->name . ',')
            ->line('The institution has requested a secure password setup/reset link for your student ERP account.')
            ->action('Set Student Password', $url)
            ->line('This one-time link expires in 24 hours.')
            ->line('If you did not request this, you can ignore this email. Your current password will remain unchanged.')
            ->salutation('Regards, OolaEdNerve Team');
    }
}
