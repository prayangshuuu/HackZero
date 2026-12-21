<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

final class HelpArticle extends Model
{
    protected $fillable = ['title', 'category', 'body', 'published'];

    protected function casts(): array
    {
        return ['published' => 'boolean'];
    }
}
