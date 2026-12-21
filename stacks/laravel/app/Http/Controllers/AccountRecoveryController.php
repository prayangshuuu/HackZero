<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Auth\Events\Verified;
use Illuminate\Foundation\Auth\EmailVerificationRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Illuminate\View\View;
use Symfony\Component\Mailer\Exception\TransportExceptionInterface;

final class AccountRecoveryController
{
    public function sendResetLink(Request $request): RedirectResponse
    {
        $email = $request->validate(['email' => ['required', 'email', 'max:254']])['email'];

        if (! config('mail.auth_enabled')) {
            return back()->with('status', 'We can’t send emails right now. Please try again later.');
        }

        try {
            $email = Str::lower($email);
            $delivery = null;
            DB::transaction(function () use ($email, &$delivery): void {
                $user = User::query()->where('email', $email)->where('is_demo', false)->lockForUpdate()->first();
                if ($user) {
                    Password::sendResetLink(['email' => $email, 'is_demo' => false], function (User $account, string $token) use (&$delivery): void {
                        $delivery = fn () => $account->sendPasswordResetNotification($token);
                    });
                }
            });
            $delivery?->__invoke();
        } catch (TransportExceptionInterface) {
            // Keep the response uniform for registered and unknown email addresses.
        }

        return back()->with('status', 'If that address has an account, a password reset link is on its way.');
    }

    public function resetForm(string $token): View
    {
        return view('auth.reset-password', ['token' => $token]);
    }

    public function reset(Request $request): RedirectResponse
    {
        $details = $request->validate([
            'token' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:254'],
            'password' => ['required', 'string', 'min:12', 'max:72', 'confirmed'],
        ]);

        if (strlen($details['password']) > 72 || str_contains($details['password'], "\0")) {
            throw ValidationException::withMessages(['password' => 'Enter a password of up to 72 bytes without null characters.']);
        }

        $details['email'] = Str::lower($details['email']);

        $status = DB::transaction(function () use ($details): string {
            // Serialize resets for an account so a valid token can only change its password once.
            $account = User::query()->where('email', $details['email'])->where('is_demo', false)->lockForUpdate()->first();

            if (! $account) {
                return Password::INVALID_TOKEN;
            }

            return Password::reset($details + ['is_demo' => false], function (User $user, string $password): void {
                $user->password = $password;
                $user->setRememberToken(Str::random(60));
                $user->save();

                if (config('session.driver') === 'database') {
                    DB::table(config('session.table', 'sessions'))->where('user_id', $user->id)->delete();
                }

                DB::table('email_sign_in_codes')->where('user_id', $user->id)->delete();
                event(new PasswordReset($user));
            });
        });

        if ($status !== Password::PASSWORD_RESET) {
            throw ValidationException::withMessages(['email' => 'The reset link is invalid or has expired.']);
        }

        return to_route('login')->with('status', 'Your password has been reset.');
    }

    public function confirm(Request $request): RedirectResponse
    {
        $password = $request->validate(['password' => ['required', 'string', 'max:72']])['password'];
        $user = $request->user();
        abort_if($user->is_demo, 403);

        if (strlen($password) > 72 || str_contains($password, "\0") || ! Hash::check($password, $user->password)) {
            throw ValidationException::withMessages(['password' => 'The password was not accepted.']);
        }

        $request->session()->passwordConfirmed();

        return redirect()->intended(route(Route::has('profile.security') ? 'profile.security' : 'dashboard'));
    }

    public function verificationNotice(Request $request): View|RedirectResponse
    {
        abort_if($request->user()->is_demo, 403);

        return $request->user()->hasVerifiedEmail() ? to_route(Route::has('profile.edit') ? 'profile.edit' : 'dashboard') : view('auth.verify-email');
    }

    public function sendVerification(Request $request): RedirectResponse
    {
        $user = $request->user();
        abort_if($user->is_demo, 403);

        if ($user->hasVerifiedEmail()) {
            return to_route(Route::has('profile.edit') ? 'profile.edit' : 'dashboard');
        }

        if (! config('mail.auth_enabled')) {
            return back()->with('status', 'We can’t send emails right now. Please try again later.');
        }

        try {
            $user->sendEmailVerificationNotification();
        } catch (TransportExceptionInterface) {
            return back()->with('status', 'We can’t send emails right now. Please try again later.');
        }

        return back()->with('status', 'A new verification link has been sent to your email address.');
    }

    public function verify(EmailVerificationRequest $request): RedirectResponse
    {
        abort_if($request->user()->is_demo, 403);
        DB::transaction(function () use ($request): void {
            $user = User::query()->whereKey($request->user()->id)->lockForUpdate()->firstOrFail();
            abort_unless($user->getEmailForVerification() === $request->user()->getEmailForVerification(), 403);

            if (! $user->hasVerifiedEmail() && $user->markEmailAsVerified()) {
                event(new Verified($user));
            }
        });

        return to_route(Route::has('profile.edit') ? 'profile.edit' : 'dashboard')->with('status', 'Email address verified.');
    }
}
