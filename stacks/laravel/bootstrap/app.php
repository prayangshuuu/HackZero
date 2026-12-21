<?php

use App\Http\Api\ApiErrors;
use App\Http\Middleware\ApplyPlatformBranding;
use App\Http\Middleware\PlatformMaintenance;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        apiPrefix: 'api/v1',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // Installed platform kits add their web middleware here.
        $middleware->appendToGroup('web', ApplyPlatformBranding::class);
        $middleware->appendToGroup('web', PlatformMaintenance::class);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->dontFlash(['token', 'code']);
        ApiErrors::configure($exceptions);
    })
    ->create();
