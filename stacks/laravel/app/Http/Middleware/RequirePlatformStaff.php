<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

final class RequirePlatformStaff
{
    public function handle(Request $request, Closure $next): Response
    {
        $account = $request->user();
        abort_unless($account?->is_staff && ! $account->is_demo, 403);

        return $next($request);
    }
}
