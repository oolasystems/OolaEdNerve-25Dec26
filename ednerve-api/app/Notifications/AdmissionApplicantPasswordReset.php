<?php

namespace App\Notifications;

use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class AdmissionApplicantPasswordReset extends Notification
{
    public function __construct(
        private readonly string $url,
        private readonly string $institutionName,
    ) {}

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage())
            ->subject('Reset Your OolaEdNerve Applicant Password')
            ->greeting('Hello '.$notifiable->full_name.',')
            ->line('A password reset was requested for your applicant account at '.$this->institutionName.'.')
            ->action('Reset Password', $this->url)
            ->line('This link expires in 30 minutes and can be used only once.')
            ->line('If you did not request this reset, you can ignore this email. Your current password will remain unchanged.');
    }
}
