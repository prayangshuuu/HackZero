<?php

namespace App\Models;

use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Str;
use Laravel\Passkeys\Contracts\PasskeyUser;
use Laravel\Passkeys\PasskeyAuthenticatable;

final class User extends Authenticatable implements MustVerifyEmail, PasskeyUser
{
    use Notifiable, PasskeyAuthenticatable;

    protected $hidden = ['password', 'remember_token'];

    /** An isolated, passwordless demo member. */
    public static function createDemo(): self
    {
        $user = new self;
        $user->name = 'Demo member';
        $user->email = 'demo-'.Str::uuid().'@example.invalid';
        $user->is_demo = true;
        $user->save();

        return $user;
    }

    protected function casts(): array
    {
        return [
            'is_staff' => 'boolean',
            'is_demo' => 'boolean',
            'password' => 'hashed',
            'email_verified_at' => 'datetime',
        ];
    }
}
