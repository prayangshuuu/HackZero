<?php

return [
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
