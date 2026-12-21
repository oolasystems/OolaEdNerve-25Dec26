<?php

return [
    /*
    |--------------------------------------------------------------------------
    | Notification Dispatch Mode
    |--------------------------------------------------------------------------
    |
    | Supported modes:
    | - "auto": uses queued delivery when a non-sync queue connection is
    |   explicitly enabled via NOTIFICATIONS_QUEUE_ENABLED=true, otherwise
    |   falls back to synchronous execution so local/shared hosting works
    |   without a background worker.
    | - "queue": dispatches email deliveries onto the configured queue.
    | - "sync": always executes deliveries immediately in-process.
    |
    */
    'dispatch_mode' => env('NOTIFICATIONS_DISPATCH_MODE', 'auto'),

    'queue_enabled' => (bool) env('NOTIFICATIONS_QUEUE_ENABLED', false),

    'queue_name' => env('NOTIFICATIONS_QUEUE_NAME', 'default'),

    'max_attempts' => (int) env('NOTIFICATIONS_MAX_ATTEMPTS', 3),

    'retry_backoff_seconds' => [60, 300, 900],
];
