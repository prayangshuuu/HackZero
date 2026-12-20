<?php

namespace App\Http\Controllers\Api;

use App\Http\Api\ApiError;
use App\Models\ApiToken;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

final class TokenController
{
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'intent' => ['required', 'string', 'in:demo,password'],
            'login' => ['required_if:intent,password', 'string', 'max:254'],
            'password' => ['required_if:intent,password', 'string', 'max:128'],
        ]);

        if ($data['intent'] === 'demo') {
            if (! config('hackzero.demo')) {
                throw new ApiError(403, 'demo_disabled', 'Demo access is disabled.');
            }
            $user = User::createDemo();
        } else {
            $user = User::query()
                ->where('email', Str::lower($data['login']))
                ->where('is_demo', false)
                ->first();
            if ($user === null || $user->password === null || strlen($data['password']) > 72
                || ! Hash::check($data['password'], $user->password)) {
                throw new ApiError(401, 'invalid_credentials', 'The login or password was not accepted.');
            }
        }

        [$raw, $token] = ApiToken::issue($user);

        return response()->json([
            'token' => $raw,
            'tokenType' => 'Bearer',
            'expiresAt' => $token->expires_at->utc()->format('Y-m-d\TH:i:s\Z'),
            'user' => self::user($user),
        ], 201);
    }

    public function destroy(Request $request): Response
    {
        $request->attributes->get('api_token')->delete();

        return response()->noContent();
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json(['user' => self::user($request->user())]);
    }

    /** @return array{id: string, name: string, role: string} */
    public static function user(User $user): array
    {
        return ['id' => (string) $user->id, 'name' => $user->name, 'role' => $user->is_staff ? 'admin' : 'user'];
    }
}
