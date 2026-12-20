<?php

namespace App\Http\Controllers\Api;

use App\Http\Api\ApiError;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;

final class WorkspaceApiController
{
    public function projects(Request $request): JsonResponse
    {
        $rows = DB::table('workspace_projects')
            ->where('user_id', $request->user()->id)
            ->orderByDesc('id')
            ->limit(50)
            ->get();

        return response()->json([
            'projects' => $rows->map(fn ($r) => [
                'id' => (string) $r->id,
                'title' => $r->title,
                'notes' => $r->notes ?? '',
            ])->all(),
        ]);
    }

    public function createProject(Request $request): JsonResponse
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:100'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);

        $id = DB::table('workspace_projects')->insertGetId([
            'user_id' => $request->user()->id,
            'title' => trim($data['title']),
            'notes' => trim((string) ($data['notes'] ?? '')),
        ]);

        return response()->json([
            'project' => [
                'id' => (string) $id,
                'title' => trim($data['title']),
                'notes' => trim((string) ($data['notes'] ?? '')),
            ],
        ], 201);
    }

    public function deleteProject(Request $request, int $id): Response
    {
        $deleted = DB::table('workspace_projects')
            ->where('id', $id)
            ->where('user_id', $request->user()->id)
            ->delete();

        if ($deleted === 0) {
            throw new ApiError(404, 'not_found', 'Project not found.');
        }

        return response()->noContent();
    }

    public function notifications(Request $request): JsonResponse
    {
        $notifications = DB::table('workspace_notifications')
            ->where('user_id', $request->user()->id)
            ->orderByDesc('id')
            ->limit(30)
            ->get()
            ->map(fn ($r) => [
                'id' => (string) $r->id,
                'kind' => $r->kind,
                'message' => $r->text,
                'seen' => (bool) $r->read,
            ])->all();

        $files = DB::table('workspace_files')
            ->where('user_id', $request->user()->id)
            ->orderByDesc('id')
            ->limit(10)
            ->get(['id', 'name'])
            ->map(fn ($r) => ['id' => (string) $r->id, 'name' => $r->name])
            ->all();

        return response()->json(['notifications' => $notifications, 'files' => $files]);
    }

    public function markRead(Request $request): JsonResponse
    {
        $updated = DB::table('workspace_notifications')
            ->where('user_id', $request->user()->id)
            ->where('read', false)
            ->update(['read' => true]);

        return response()->json(['ok' => true, 'updated' => $updated]);
    }
}
