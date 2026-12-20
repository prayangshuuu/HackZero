<?php

// Usage: php laravel_retained_project.php <app directory> create|check

use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Facades\DB;

[$script, $directory, $mode] = $argv + [null, null, null];
require $directory.'/vendor/autoload.php';
$app = require $directory.'/bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();

if ($mode === 'create') {
    $owner = DB::table('users')->insertGetId([
        'name' => 'Isolation test',
        'email' => 'isolation@example.test',
        'is_staff' => false,
    ]);
    DB::table('workspace_projects')->insert(['user_id' => $owner, 'title' => 'Retained project']);
    exit(0);
}

$count = DB::table('workspace_projects')
    ->join('users', 'users.id', '=', 'workspace_projects.user_id')
    ->where('users.email', 'isolation@example.test')
    ->where('workspace_projects.title', 'Retained project')
    ->count();
exit($mode === 'check' && $count === 1 ? 0 : 1);
