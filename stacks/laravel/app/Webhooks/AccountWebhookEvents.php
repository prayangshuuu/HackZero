<?php

namespace App\Webhooks;

use App\Models\AccountWebhook;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Str;

final class AccountWebhookEvents
{
    public const EVENTS = [
        'account.profile.updated' => 'Account details change',
        'account.password.updated' => 'Account password changes',
    ];

    public static function register(): void
    {
        foreach (array_keys(self::EVENTS) as $event) {
            Event::listen($event, static function (int $userId) use ($event): void {
                AccountWebhook::query()
                    ->where('user_id', $userId)
                    ->where('is_active', true)
                    ->whereJsonContains('events', $event)
                    ->increment('events_count', 1, ['last_event' => self::body(self::payload($event))]);
            });
        }
    }

    /** @return array{event: string, id: string, createdAt: string} */
    public static function payload(string $event): array
    {
        return [
            'event' => $event,
            'id' => (string) Str::uuid(),
            'createdAt' => now()->toIso8601String(),
        ];
    }

    /** @param array{event: string, id: string, createdAt: string} $payload */
    public static function body(array $payload): string
    {
        return json_encode($payload, JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES);
    }

    public static function signature(string $body, string $secret): string
    {
        return hash_hmac('sha256', $body, $secret);
    }
}
