<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

final class AccountWebhook extends Model
{
    protected $fillable = ['user_id', 'url', 'events', 'secret', 'is_active'];

    protected $hidden = ['secret'];

    protected function casts(): array
    {
        return [
            'events' => 'array',
            'secret' => 'encrypted',
            'is_active' => 'boolean',
            'last_event' => 'array',
        ];
    }
}
