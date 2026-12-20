<?php

namespace App\Http\Middleware;

use App\Http\Api\ApiErrors;
use App\Models\ApiToken;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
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

        Auth::setUser($token->user);
        $request->attributes->set('api_token', $token);

        return $next($request);
    }
}
