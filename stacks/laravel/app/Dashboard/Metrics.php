<?php

namespace App\Dashboard;

use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

final class Metrics
{
    public function member(User $user): array
    {
        $tasks = $this->taskCounts($user);

        return [
            'projects' => Schema::hasTable('workspace_projects')
                ? DB::table('workspace_projects')->where('user_id', $user->id)->count()
                : 0,
            'files' => Schema::hasTable('workspace_files')
                ? DB::table('workspace_files')->where('user_id', $user->id)->count()
                : 0,
            'tasks' => $tasks['total'],
            'completedTasks' => $tasks['completed'],
            'openTickets' => Schema::hasTable('support_tickets')
                ? DB::table('support_tickets')
                    ->where('requester_id', $user->id)
                    ->whereIn('status', ['open', 'in_progress'])
                    ->count()
                : 0,
        ];
    }

    public function recentProjects(User $user): Collection
    {
        if (! Schema::hasTable('workspace_projects')) {
            return collect();
        }

        return DB::table('workspace_projects')->where('user_id', $user->id)
            ->orderByDesc('id')->limit(5)->get(['id', 'title']);
    }

    public function operator(): array
    {
        $tasks = $this->taskCounts();

        return [
            'users' => User::query()->count(),
            'staff' => User::query()->where('is_staff', true)->count(),
            'projects' => Schema::hasTable('workspace_projects') ? DB::table('workspace_projects')->count() : 0,
            'files' => Schema::hasTable('workspace_files') ? DB::table('workspace_files')->count() : 0,
            'openTasks' => $tasks['total'] - $tasks['completed'],
            'completedTasks' => $tasks['completed'],
            'openTickets' => Schema::hasTable('support_tickets')
                ? DB::table('support_tickets')->whereIn('status', ['open', 'in_progress'])->count()
                : 0,
            'auditEvents' => Schema::hasTable('audit_logs')
                ? DB::table('audit_logs')->count()
                : 0,
        ];
    }

    /** @return array{total: int, completed: int} */
    private function taskCounts(?User $user = null): array
    {
        if (! Schema::hasTable('toolkit_tasks')) {
            return ['total' => 0, 'completed' => 0];
        }

        $query = DB::table('toolkit_tasks');
        if ($user !== null) {
            $query->where('user_id', $user->id);
        }

        $counts = $query->selectRaw('count(*) as total, count(case when done then 1 end) as completed')->first();

        return ['total' => (int) $counts->total, 'completed' => (int) $counts->completed];
    }
}
