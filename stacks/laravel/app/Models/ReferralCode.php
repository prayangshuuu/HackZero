<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;

final class ReferralCode extends Model
{
    protected function casts(): array
    {
        return ['active' => 'boolean'];
    }

    public static function attribute(User $user, ?string $code): void
    {
        if ($code === null) {
            return;
        }

        $link = self::query()->where('code', $code)->where('active', true)->lockForUpdate()->first();

        if ($link && (int) $link->user_id !== $user->id) {
            DB::table('referral_attributions')->insert([
                'inviter_id' => $link->user_id,
                'referred_id' => $user->id,
                'code' => $link->code,
                'created_at' => now(),
            ]);
        }
    }
}
