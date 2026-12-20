<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** A revocable bearer token. Only its SHA-256 digest is stored. */
final class ApiToken extends Model
{
    public const PREFIX = 'hz_';

    protected $fillable = [];

    protected $hidden = ['token_hash'];

    public static function digest(string $token): string
    {
        return hash('sha256', $token);
    }

    /**
     * @param  array{name: string, days: int, abilities: list<string>}|null  $details
     * @return array{0: string, 1: self}
     */
    public static function issue(User $user, ?array $details = null): array
    {
        $raw = self::PREFIX.rtrim(strtr(base64_encode(random_bytes(32)), '+/', '-_'), '=');
        $token = new self;
        $token->user_id = $user->id;
        $token->token_hash = self::digest($raw);
        $token->expires_at = now()->addDays($details['days'] ?? (int) config('hackzero.api_token_days'));
        $token->name = $details['name'] ?? null;
        $token->abilities = $details['abilities'] ?? null;
        $token->save();

        return [$raw, $token];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function can(string $ability): bool
    {
        return $this->abilities === null || in_array($ability, $this->abilities, true);
    }

    protected function casts(): array
    {
        return [
            'abilities' => 'array',
            'expires_at' => 'immutable_datetime',
            'last_used_at' => 'immutable_datetime',
        ];
    }
}
