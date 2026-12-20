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
            'staff' => User::query()->where('is_staff', true)->count(),
            'openTickets' => Schema::hasTable('support_tickets')
                ? DB::table('support_tickets')->whereIn('status', ['open', 'in_progress'])->count()
                : 0,
            'auditEvents' => Schema::hasTable('audit_logs')
                ? DB::table('audit_logs')->count()
                : 0,
        ];
    }
}
