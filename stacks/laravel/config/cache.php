<?php

return [
    'limiter' => env('APP_ENV') === 'testing' ? 'array' : env('CACHE_LIMITER', 'file'),
];
