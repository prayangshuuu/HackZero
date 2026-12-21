<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Notifications\EmailSignInCode;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Illuminate\View\View;
use Symfony\Component\Mailer\Exception\TransportExceptionInterface;

final class EmailSignInController
{
    public function show(Request $request): View
    {
        return view('email-sign-in.check-code', [
            'email' => $request->session()->get('email_sign_in.email'),
            'remember' => $request->session()->get('email_sign_in.remember', false),
        ]);
    }

    public function send(Request $request): RedirectResponse
    {
        $email = Str::lower($request->validate([
            'email' => ['required', 'email', 'max:254'],
            'remember' => ['sometimes', 'boolean'],
        ])['email']);
        if (! config('mail.auth_enabled')) {
            return to_route('login.code')->with('status', 'We can’t send emails right now. Sign in with your password instead.');
        }

        $limit = 'email-sign-in:'.hash('sha256', $email);

        if (RateLimiter::tooManyAttempts($limit, 3)) {
            return to_route('login.code')->with('status', 'Please wait a minute before asking for another code.');
        }

        RateLimiter::hit($limit, 60);

        $challenge = (string) Str::uuid();
        $request->session()->put('email_sign_in', [
            'challenge' => $challenge,
            'email' => $email,
            'remember' => $request->boolean('remember'),
        ]);

        $user = User::query()->where('email', $email)->where('is_demo', false)->whereNotNull('email_verified_at')->first();

        if ($user) {
            $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
            DB::table('email_sign_in_codes')->upsert([[
                'user_id' => $user->id,
                'challenge' => $challenge,
                'code_hash' => Hash::make($challenge.$code),
                'expires_at' => now()->addMinutes(10),
                'attempts' => 0,
            ]], ['user_id'], ['challenge', 'code_hash', 'expires_at', 'attempts']);

            try {
                $user->notify(new EmailSignInCode($code));
            } catch (TransportExceptionInterface) {
                DB::table('email_sign_in_codes')->where('challenge', $challenge)->delete();
            }
        }

        return to_route('login.code');
    }

    public function verify(Request $request, SessionController $sessions): RedirectResponse
    {
        $code = $request->validate(['code' => ['required', 'string', 'regex:/\A[0-9]{6}\z/']])['code'];
        $challenge = $request->session()->get('email_sign_in.challenge');

        if (! is_string($challenge)) {
            return to_route('login.code');
        }

        $active = DB::table('email_sign_in_codes')->where('challenge', $challenge)->where('expires_at', '>', now());

        if ((clone $active)->where('attempts', '<', 5)->increment('attempts')) {
            $record = $active->first();
            if ($record && Hash::check($challenge.$code, $record->code_hash)) {
                $user = User::query()->whereKey($record->user_id)->where('is_demo', false)
                    ->where('email', $request->session()->get('email_sign_in.email'))->whereNotNull('email_verified_at')->first();
                if ($user && $active->delete() === 1) {
                    $remember = $request->session()->pull('email_sign_in.remember', false);
                    $request->session()->forget('email_sign_in');

                    return $sessions->start($request, $user, $remember);
                }
            }
        }

        throw ValidationException::withMessages(['code' => 'The code was not accepted. Try again or send a new code.']);
    }
}
