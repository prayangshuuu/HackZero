<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Symfony\Component\HttpFoundation\Response;

final class ApplyPlatformBranding
{
    public function handle(Request $request, Closure $next): Response
    {
        if (! $request->is('health') && Schema::hasTable('platform_branding')) {
            $branding = DB::table('platform_branding')->find(1);
            if ($branding && preg_match('/\A#[0-9a-fA-F]{6}\z/', $branding->accent)) {
                $request->attributes->set('platformBranding', $branding);
            }
        }

        return $next($request);
    }
}
