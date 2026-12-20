<?php

namespace App\Workspace;

use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;

final readonly class Records
{
    public function __construct(public int $owner) {}

    public function projects(): Builder
    {
        return DB::table('workspace_projects')->where('user_id', $this->owner);
    }

    public function files(): Builder
    {
        return DB::table('workspace_files')->where('user_id', $this->owner);
    }

    public function notifications(): Builder
    {
        return DB::table('workspace_notifications')->where('user_id', $this->owner);
    }

    public function lockOwner(): void
    {
        DB::table('users')->where('id', $this->owner)->lockForUpdate()->first();
    }

    public function notify(string $kind, string $text): void
    {
        DB::transaction(function () use ($kind, $text): void {
            $this->lockOwner();
            $this->notifications()->insert([
                'user_id' => $this->owner,
                'kind' => $kind,
                'text' => $text,
            ]);

            $recent = $this->notifications()->orderByDesc('id')->limit(30)->pluck('id');
            $this->notifications()->whereNotIn('id', $recent)->delete();
        });
    }
}
