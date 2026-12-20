<?php

return [
    'default' => env('MAIL_MAILER', 'array'),
    'auth_enabled' => env('APP_ENV') === 'testing' || env('MAIL_MAILER') === 'smtp',
    'from' => [
        'address' => env('MAIL_FROM_ADDRESS', 'accounts@example.invalid'),
        'name' => env('MAIL_FROM_NAME', 'HackZero'),
    ],
];
