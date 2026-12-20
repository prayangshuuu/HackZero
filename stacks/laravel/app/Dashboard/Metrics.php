<?php

namespace App\Dashboard;

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

final class Metrics
{
    public function member(User $user): array
    {
        return [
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
        ];
    }

    public function operator(): array
    {
        return [
            'users' => User::query()->count(),
            'openTickets' => Schema::hasTable('support_tickets')
                ? DB::table('support_tickets')->whereIn('status', ['open', 'in_progress'])->count()
                : 0,
            'auditEvents' => Schema::hasTable('audit_logs')
                ? DB::table('audit_logs')->count()
                : 0,
        ];
    }
}
