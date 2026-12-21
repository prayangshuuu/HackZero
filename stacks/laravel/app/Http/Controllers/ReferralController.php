<?php

namespace App\Http\Controllers;

use App\Models\ReferralCode;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Illuminate\View\View;

final class ReferralController
{
    public function index(Request $request): View
    {
        $user = $request->user();
        abort_if($user->is_demo, 403);
        $codes = ReferralCode::query()->where('user_id', $user->id)->latest('id')->get();
        $signUps = DB::table('referral_attributions')->where('inviter_id', $user->id)
            ->selectRaw('code, count(*) as total')->groupBy('code')->pluck('total', 'code');

        return view('referrals.index', compact('codes', 'signUps'));
    }

    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();
        abort_if($user->is_demo, 403);
        $name = $request->validate(['name' => ['required', 'string', 'max:80']])['name'];

        DB::transaction(function () use ($user, $name): void {
            User::query()->whereKey($user->id)->lockForUpdate()->firstOrFail();
            if (ReferralCode::query()->where('user_id', $user->id)->count() >= 20) {
                throw ValidationException::withMessages(['name' => 'Delete an existing link before adding another.']);
            }

            $code = new ReferralCode;
            $code->user_id = $user->id;
            $code->name = $name;
            $code->code = Str::random(24);
            $code->active = true;
            $code->save();
        });

        return to_route('referrals.index')->with('status', 'Referral link created.');
    }

    public function update(Request $request, int $id): RedirectResponse
    {
        $code = $this->owned($request, $id);
        $data = $request->validate(['name' => ['required', 'string', 'max:80'], 'active' => ['required', 'boolean']]);
        $code->name = $data['name'];
        $code->active = $request->boolean('active');
        $code->save();

        return to_route('referrals.index')->with('status', 'Referral link updated.');
    }

    public function destroy(Request $request, int $id): RedirectResponse
    {
        $this->owned($request, $id)->delete();

        return to_route('referrals.index')->with('status', 'Referral link deleted.');
    }

    public function join(Request $request, string $code): RedirectResponse
    {
        abort_unless(ReferralCode::query()->where('code', $code)->where('active', true)->exists(), 404);
        $request->session()->put('referral_code', $code);

        return to_route('register');
    }

    private function owned(Request $request, int $id): ReferralCode
    {
        $user = $request->user();
        abort_if($user->is_demo, 403);

        return ReferralCode::query()->where('user_id', $user->id)->findOrFail($id);
    }
}
