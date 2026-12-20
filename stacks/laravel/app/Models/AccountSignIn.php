<?php

namespace App\Models;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

final class AccountSignIn
{
    public static function record(User $user, Request $request): void
    {
        $records = DB::table('account_sign_ins')->where('user_id', $user->id);
        $records->insert([
            'user_id' => $user->id,
            'device' => self::device($request->userAgent() ?? ''),
            'ip_address' => $request->ip(),
            'signed_in_at' => now(),
        ]);

        $oldestVisible = (clone $records)->orderByDesc('id')->offset(4)->value('id');

        if ($oldestVisible !== null) {
            $records->where('id', '<', $oldestVisible)->delete();
        }
    }

    public static function recent(User $user): array
    {
        return DB::table('account_sign_ins')->where('user_id', $user->id)
            ->orderByDesc('id')->limit(5)->get(['device', 'ip_address', 'signed_in_at'])->all();
    }

    private static function device(string $agent): string
    {
        $browser = match (true) {
            Str::contains($agent, ['Edg', 'Edge']) => 'Edge',
            Str::contains($agent, ['OPR', 'Opera']) => 'Opera',
            Str::contains($agent, ['Firefox', 'FxiOS']) => 'Firefox',
            Str::contains($agent, ['Chrome', 'CriOS']) => 'Chrome',
            Str::contains($agent, 'Safari') => 'Safari',
            default => 'A browser',
        };

        $platform = match (true) {
            Str::contains($agent, ['iPad', 'iPhone']) => 'iPhone or iPad',
            Str::contains($agent, 'Android') => 'Android',
            Str::contains($agent, 'Mac') => 'Mac',
            Str::contains($agent, 'Windows') => 'Windows',
            Str::contains($agent, 'Linux') => 'Linux',
            default => null,
        };

        return $platform ? $browser.' on '.$platform : $browser;
    }
}
