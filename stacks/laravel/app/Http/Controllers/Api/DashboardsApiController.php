<?php

namespace App\Http\Controllers\Api;

use App\Http\Api\ApiError;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

final class DashboardsApiController
{
    public function user(Request $request): JsonResponse
    {
        $user = $request->user();

        return response()->json([
            'role' => $user->is_staff ? 'admin' : 'user',
            'user' => TokenController::user($user),
            'summary' => [
                'projects' => Schema::hasTable('workspace_projects')
                    ? DB::table('workspace_projects')->where('user_id', $user->id)->count()
                    : 0,
                'tasks' => Schema::hasTable('toolkit_tasks')
                    ? DB::table('toolkit_tasks')->where('user_id', $user->id)->count()
                    : 0,
                'openTickets' => Schema::hasTable('support_tickets')
                    ? DB::table('support_tickets')
                        ->where('requester_id', $user->id)
                        ->whereIn('status', ['open', 'in_progress'])
                        ->count()
                    : 0,
                'unreadNotifications' => Schema::hasTable('workspace_notifications')
                    ? DB::table('workspace_notifications')
                        ->where('user_id', $user->id)
                        ->where('read', false)
                        ->count()
                    : 0,
            ],
        ]);
    }

    public function admin(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! $user->is_staff) {
            throw new ApiError(403, 'forbidden', 'Admin access is required.');
        }

        $open = Schema::hasTable('support_tickets')
            ? DB::table('support_tickets')->where('status', 'open')->count()
            : 0;
        $inProgress = Schema::hasTable('support_tickets')
            ? DB::table('support_tickets')->where('status', 'in_progress')->count()
            : 0;
        $resolved = Schema::hasTable('support_tickets')
            ? DB::table('support_tickets')->where('status', 'resolved')->count()
            : 0;
        $closed = Schema::hasTable('support_tickets')
            ? DB::table('support_tickets')->where('status', 'closed')->count()
            : 0;
        $auditEvents = Schema::hasTable('audit_logs')
            ? DB::table('audit_logs')->count()
            : 0;
        $maintenanceMode = Schema::hasTable('system_settings')
            ? (bool) (DB::table('system_settings')->where('id', 1)->value('maintenance_mode') ?? false)
            : false;

        return response()->json([
            'role' => 'admin',
            'user' => TokenController::user($user),
            'summary' => [
                'totalUsers' => DB::table('users')->count(),
                'openTickets' => $open + $inProgress,
                'auditEvents' => $auditEvents,
                'maintenanceMode' => $maintenanceMode,
            ],
            'queues' => [
                'open' => $open,
                'inProgress' => $inProgress,
                'resolved' => $resolved,
                'closed' => $closed,
            ],
        ]);
    }
}
