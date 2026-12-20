<?php

namespace App\Http\Controllers\Api;

use App\Http\Api\ApiError;
use App\Models\AuditLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class AuditLogsApiController
{
    public function index(Request $request): JsonResponse
    {
        if (! $request->user()->is_staff) {
            throw new ApiError(403, 'forbidden', 'Admin access is required.');
        }

        $query = AuditLog::query()->orderByDesc('id');
        if ($action = $request->query('action')) {
            $query->where('action', $action);
        }
        if ($resourceType = $request->query('resourceType')) {
            $query->where('resource_type', $resourceType);
        }
        $limit = max(1, min((int) $request->query('limit', 50), 100));

        return response()->json([
            'logs' => $query->limit($limit)->get()->map(fn (AuditLog $log) => $log->toPayload())->all(),
        ]);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        if (! $request->user()->is_staff) {
            throw new ApiError(403, 'forbidden', 'Admin access is required.');
        }

        $log = AuditLog::query()->find($id);
        if ($log === null) {
            throw new ApiError(404, 'not_found', 'Audit log entry not found.');
        }

        return response()->json(['log' => $log->toPayload()]);
    }
}
