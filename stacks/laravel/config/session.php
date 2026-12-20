<?php

$driver = env('SESSION_DRIVER', 'database');

return [
    'driver' => $driver === 'array' && env('APP_ENV') !== 'testing' ? 'database' : $driver,
    'encrypt' => true,
    'secure' => env('APP_ENV', 'production') === 'production',
    'http_only' => true,
    'same_site' => 'lax',
];
