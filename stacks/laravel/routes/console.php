<?php

use App\Models\User;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Str;

Artisan::command('hackzero:operator {email}', function (): int {
    $email = Str::lower((string) $this->argument('email'));
    if (! filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 254) {
        $this->error('Enter a valid email address.');

        return 1;
    }

    if (User::query()->where('email', $email)->exists()) {
        $this->error('An account already uses that email address.');

        return 1;
    }

    $password = $this->secret('Operator password (12 to 72 bytes)');
    if (! is_string($password) || strlen($password) < 12 || strlen($password) > 72) {
        $this->error('Choose a password between 12 and 72 bytes.');

        return 1;
    }

    $user = new User;
    $user->name = 'Operator';
    $user->email = $email;
    $user->password = $password;
    $user->is_staff = true;
    $user->save();
    $this->info('Operator account created.');

    return 0;
})->purpose('Create a Laravel staff account interactively');
