<?php

namespace App\Notifications;

use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class AdmissionApplicantEmailVerification extends Notification
{
    // Intentionally NOT queued: applicant email verification is a
    // time-critical, synchronous part of registration. With
    // QUEUE_CONNECTION=database a queued notification would sit in the
    // jobs table until a worker runs, silently dropping verification
    // emails. Sending synchronously guarantees the link reaches the
    // applicant before they leave the registration flow.
    public function __construct(
        private readonly string $verificationUrl,
        private readonly string $institutionName,
    ) {}

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('Verify your applicant email address')
            ->greeting('Hello '.$notifiable->full_name.',')
            ->line('You have registered for the admissions portal of '.$this->institutionName.'.')
            ->line('Use the button below to verify your email address. This link expires in 24 hours and can be used only once.')
            ->action('Verify Email Address', $this->verificationUrl)
            ->line('If you did not initiate this registration, you can ignore this email.');
    }
}
