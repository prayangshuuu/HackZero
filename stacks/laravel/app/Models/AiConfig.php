<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AiConfig extends Model
{
    protected $fillable = [
        'owner_id',
        'api_url',
        'api_key',
        'model',
        'system_prompt',
        'temperature',
        'max_tokens',
        'top_k',
    ];
}
