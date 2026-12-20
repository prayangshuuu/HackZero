<?php

// Usage: php laravel_retained_ticket.php <app directory> create|check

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
    DB::table('support_tickets')->insert([
        'requester_id' => $owner,
        'requester_name' => 'Isolation test',
        'subject' => 'Retained ticket',
        'description' => 'A fictional ticket for isolation testing.',
    ]);
    exit(0);
}

$count = DB::table('support_tickets')
    ->join('users', 'users.id', '=', 'support_tickets.requester_id')
    ->where('users.email', 'isolation@example.test')
    ->where('support_tickets.subject', 'Retained ticket')
    ->count();
exit($mode === 'check' && $count === 1 ? 0 : 1);
