<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\View\View;

final class RoleDashboardsController
{
    public function index(Request $request): View
    {
        $user = $request->user();
        $myProjects = Schema::hasTable('workspace_projects')
            ? DB::table('workspace_projects')->where('user_id', $user->id)->count()
            : 0;
        $myTasks = Schema::hasTable('toolkit_tasks')
            ? DB::table('toolkit_tasks')->where('user_id', $user->id)->count()
            : 0;
        $myOpenTickets = Schema::hasTable('support_tickets')
            ? DB::table('support_tickets')
                ->where('requester_id', $user->id)
                ->whereIn('status', ['open', 'in_progress'])
                ->count()
            : 0;
        $allOpenTickets = ($user->is_staff && Schema::hasTable('support_tickets'))
            ? DB::table('support_tickets')->whereIn('status', ['open', 'in_progress'])->count()
            : 0;
        $auditEvents = ($user->is_staff && Schema::hasTable('audit_logs'))
            ? DB::table('audit_logs')->count()
            : 0;

        return view('dashboards.index', [
            'myProjects' => $myProjects,
            'myTasks' => $myTasks,
            'myOpenTickets' => $myOpenTickets,
            'allOpenTickets' => $allOpenTickets,
            'auditEvents' => $auditEvents,
        ]);
    }
}
