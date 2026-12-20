<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** A revocable bearer token. Only its SHA-256 digest is stored. */
final class ApiToken extends Model
{
    public const PREFIX = 'hz_';

    protected $fillable = [];

    public static function digest(string $token): string
    {
        return hash('sha256', $token);
    }

    /** @return array{0: string, 1: self} */
    public static function issue(User $user): array
    {
        $raw = self::PREFIX.rtrim(strtr(base64_encode(random_bytes(32)), '+/', '-_'), '=');
        $token = new self;
        $token->user_id = $user->id;
        $token->token_hash = self::digest($raw);
        $token->expires_at = now()->addDays((int) config('hackzero.api_token_days'));
        $token->save();

        return [$raw, $token];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    protected function casts(): array
    {
        return ['expires_at' => 'immutable_datetime'];
    }
}
