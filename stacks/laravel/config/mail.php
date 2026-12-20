<?php

return [
    'default' => env('MAIL_MAILER', 'array'),
    'auth_enabled' => env('APP_ENV') === 'testing' || env('MAIL_MAILER') === 'smtp',
    'from' => [
        'address' => env('MAIL_FROM_ADDRESS', 'accounts@example.invalid'),
        'name' => env('MAIL_FROM_NAME', 'HackZero'),
    ],
    'mailers' => [
        'workspace' => [
            'transport' => 'smtp',
            'scheme' => 'smtps',
            'host' => env('HACKZERO_SMTP_HOST'),
            'port' => 465,
            'username' => env('HACKZERO_SMTP_USER'),
            'password' => env('HACKZERO_SMTP_PASSWORD'),
            'timeout' => 8,
        ],
    ],
    'workspace' => [
        'sender' => env('HACKZERO_SMTP_FROM'),
        'recipient' => env('HACKZERO_SMTP_TO'),
    ],
];
