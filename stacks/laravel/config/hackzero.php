<?php

return [
    'demo' => env('HACKZERO_DEMO', env('APP_ENV') === 'local'),
    'api_token_days' => 30,
    'openai' => [
        'key' => env('OPENAI_API_KEY'),
        'model' => env('HACKZERO_OPENAI_MODEL'),
    ],
];
