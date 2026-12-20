<?php

namespace App\Http\Controllers\Api;

use App\Http\Api\ApiError;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;

final class ToolkitApiController
{
    public function tasks(Request $request): JsonResponse
    {
        $tasks = DB::table('toolkit_tasks')
            ->where('user_id', $request->user()->id)
            ->orderBy('done')
            ->orderByDesc('id')
            ->limit(50)
            ->get()
            ->map(fn ($r) => [
                'id' => (string) $r->id,
                'title' => $r->title,
                'done' => (bool) $r->done,
            ])->all();

        return response()->json(['tasks' => $tasks]);
    }

    public function createTask(Request $request): JsonResponse
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:120'],
        ]);
        $title = trim($data['title']);
        $id = DB::table('toolkit_tasks')->insertGetId([
            'user_id' => $request->user()->id,
            'title' => $title,
            'done' => false,
        ]);

        return response()->json([
            'task' => ['id' => (string) $id, 'title' => $title, 'done' => false],
        ], 201);
    }

    public function updateTask(Request $request, int $id): JsonResponse
    {
        $task = DB::table('toolkit_tasks')
            ->where('id', $id)
            ->where('user_id', $request->user()->id)
            ->first();

        if ($task === null) {
            throw new ApiError(404, 'not_found', 'Task not found.');
        }

        $done = $request->has('done') ? (bool) $request->input('done') : ! (bool) $task->done;
        DB::table('toolkit_tasks')->where('id', $id)->update(['done' => $done]);

        return response()->json([
            'task' => ['id' => (string) $task->id, 'title' => $task->title, 'done' => $done],
        ]);
    }

    public function deleteTask(Request $request, int $id): Response
    {
        $deleted = DB::table('toolkit_tasks')
            ->where('id', $id)
            ->where('user_id', $request->user()->id)
            ->delete();

        if ($deleted === 0) {
            throw new ApiError(404, 'not_found', 'Task not found.');
        }

        return response()->noContent();
    }

    public function inspectText(Request $request): JsonResponse
    {
        $text = $request->input('text');
        if (! is_string($text)) {
            throw new ApiError(400, 'invalid_request', 'text string is required.');
        }
        $lines = $text === '' ? 0 : count(preg_split('/\r\n|\r|\n/', $text) ?: []);
        $words = trim($text) === '' ? 0 : count(preg_split('/\s+/', trim($text)) ?: []);

        return response()->json([
            'characters' => mb_strlen($text),
            'words' => $words,
            'lines' => $lines,
        ]);
    }
}
