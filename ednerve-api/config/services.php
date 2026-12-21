<?php

return [
    'nvidia' => [
        'provider' => env('AI_PROVIDER', 'nvidia'),
        'api_key' => env('NVIDIA_API_KEY'),
        'base_url' => env('NVIDIA_BASE_URL', 'https://integrate.api.nvidia.com/v1'),
        'model' => env('NVIDIA_MODEL', 'nvidia/nemotron-3.5-super-vl-120b-a12b'),
        'document_extraction_model' => env('NVIDIA_DOCUMENT_EXTRACTION_MODEL', env('NVIDIA_MODEL', 'nvidia/nemotron-3.5-super-vl-120b-a12b')),
        'document_extraction_timeout' => (int) env('NVIDIA_DOCUMENT_EXTRACTION_TIMEOUT', env('AI_TIMEOUT', 120)),
        'timeout' => (int) env('AI_TIMEOUT', 120),
        'max_retries' => (int) env('AI_MAX_RETRIES', 2),
    ],

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Resend, Postmark, AWS, and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],
    'razorpay' => [
        'key_id' => env('RAZORPAY_KEY_ID'),
        'key_secret' => env('RAZORPAY_KEY_SECRET', env('RAZORPAY_SECRET_KEY')),
        'webhook_secret' => env('RAZORPAY_WEBHOOK_SECRET'),
    ],
    'ednerve' => [
        'frontend_url' => env('FRONTEND_URL'),
    ],
];
