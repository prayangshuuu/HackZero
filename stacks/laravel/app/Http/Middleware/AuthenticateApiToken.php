<?php

namespace App\Http\Middleware;

use App\Http\Api\ApiErrors;
use App\Http\Controllers\Api\TokenController;
use App\Models\ApiToken;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;

final class AuthenticateApiToken
{
    public function handle(Request $request, Closure $next): Response
    {
        $raw = (string) $request->bearerToken();
        $token = $raw !== '' && strlen($raw) <= 128
            ? ApiToken::query()->with('user')
                ->where('token_hash', ApiToken::digest($raw))
                ->where('expires_at', '>', now())
                ->first()
            : null;

        if ($token === null || $token->user === null) {
            return ApiErrors::response(401, 'unauthorized', 'The token is not valid or has expired.', [
                'WWW-Authenticate' => 'Bearer realm="api"',
            ]);
        }

        $ability = $request->isMethodSafe() ? 'read' : 'write';
        $revokingSelf = $request->route()?->getActionName() === TokenController::class.'@destroy';
        if (! $revokingSelf && ! $token->can($ability)) {
            return ApiErrors::response(403, 'forbidden', 'This token does not have the required permission.');
        }

        Auth::setUser($token->user);
        $request->attributes->set('api_token', $token);
        $response = $next($request);

        $usedAt = now();
        $refreshBefore = $usedAt->toImmutable()->subMinute();
        if ($response->isSuccessful() && ! $revokingSelf
            && ($token->last_used_at === null || $token->last_used_at->lt($refreshBefore))) {
            DB::table('api_tokens')->where('id', $token->id)
                ->where(fn ($query) => $query->whereNull('last_used_at')->orWhere('last_used_at', '<', $refreshBefore))
                ->update(['last_used_at' => $usedAt]);
        }

        return $response;
    }
}
