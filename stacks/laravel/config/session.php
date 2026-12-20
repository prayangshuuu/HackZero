<?php

return [
    'driver' => 'array',
    'secure' => env('APP_ENV', 'production') === 'production',
    'http_only' => true,
    'same_site' => 'lax',
];
