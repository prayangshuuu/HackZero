<?php

namespace App\Http\Middleware;

use App\Http\Api\ApiErrors;
use App\Models\SystemSetting;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Symfony\Component\HttpFoundation\Response;

final class PlatformMaintenance
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        if (($user?->is_staff && ! $user->is_demo)
            || $request->is('health', 'api/v1/health')
            || $request->routeIs('login', 'login.store', 'logout', 'password.*', 'login.code*', 'login.passkey.*')
            || ($request->is('api/v1/auth/token') && $request->isMethod('DELETE'))
            || ! Schema::hasTable('system_settings')
            || ! SystemSetting::query()->whereKey(1)->value('maintenance_mode')) {
            return $next($request);
        }

        if ($request->is('api/v1/*')) {
            return ApiErrors::response(503, 'maintenance', 'The platform is temporarily down for maintenance.');
        }

        return response()->view('maintenance.index', [], 503)->header('Retry-After', '300');
    }
}
