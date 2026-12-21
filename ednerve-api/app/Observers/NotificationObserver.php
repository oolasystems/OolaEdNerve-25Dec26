<?php

namespace App\Observers;

use App\Models\Notification;

class NotificationObserver
{
    public function creating(Notification $notification): void
    {
        if ($notification->institution_id) {
            return;
        }
        $notifiable = $notification->notifiable;
        if ($notifiable && method_exists($notifiable, 'getAttribute') && $notifiable->getAttribute('institution_id')) {
            $notification->institution_id = $notifiable->institution_id;
        }
    }
}
