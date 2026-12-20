<?php

namespace App\Http\Controllers\Api;

use App\Http\Api\ApiError;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;

final class ChatApiController
{
    public function index(Request $request): JsonResponse
    {
        $messages = Cache::get('api_chat_'.$request->user()->id, []);

        return response()->json(['messages' => $messages]);
    }

    public function store(Request $request): JsonResponse
    {
        $content = $request->input('content');
        if (! is_string($content) || trim($content) === '' || mb_strlen($content) > 1000) {
            throw new ApiError(400, 'invalid_request', 'content must be 1 to 1000 characters.');
        }
        $clean = trim($content);
        $role = $request->user()->is_staff ? 'admin' : 'user';
        $now = now()->utc()->format('Y-m-d\TH:i:s\Z');
        $userMsg = [
            'id' => (string) Str::uuid(),
            'role' => 'user',
            'content' => $clean,
            'createdAt' => $now,
        ];
        $replyMsg = [
            'id' => (string) Str::uuid(),
            'role' => 'assistant',
            'content' => sprintf('Local assistant (%s): received "%s".', $role, mb_substr($clean, 0, 120)),
            'createdAt' => $now,
        ];
        $key = 'api_chat_'.$request->user()->id;
        $history = Cache::get($key, []);
        $history[] = $userMsg;
        $history[] = $replyMsg;
        Cache::put($key, array_slice($history, -50), now()->addHours(12));

        return response()->json([
            'message' => $userMsg,
            'reply' => $replyMsg,
        ], 201);
    }
}
