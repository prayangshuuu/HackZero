<?php

namespace App\Models;

use Illuminate\Foundation\Auth\User as Authenticatable;

final class User extends Authenticatable
{
    protected $hidden = ['password', 'remember_token'];

    protected function casts(): array
    {
        return [
            'is_staff' => 'boolean',
            'is_demo' => 'boolean',
            'password' => 'hashed',
        ];
    }
}
