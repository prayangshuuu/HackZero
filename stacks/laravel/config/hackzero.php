<?php

return [
    'demo' => env('HACKZERO_DEMO', env('APP_ENV') === 'local'),
    'api_token_days' => 30,
    'ai' => [
        'url' => env('AI_API_URL'),
        'key' => env('AI_API_KEY', env('OPENAI_API_KEY')),
        'model' => env('AI_MODEL', env('HACKZERO_OPENAI_MODEL', 'local-rag')),
    ],
];
