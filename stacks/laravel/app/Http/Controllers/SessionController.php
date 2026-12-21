<?php

namespace App\Http\Controllers;

use App\Models\AccountSignIn;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;

final class SessionController
{
    public function store(Request $request): RedirectResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email', 'max:254'],
            'password' => ['required', 'string', 'max:72'],
            'remember' => ['sometimes', 'boolean'],
        ]);

        $guard = Auth::guard('web');
        $guard->setRememberDuration(30 * 24 * 60);
        if (strlen($credentials['password']) > 72 || str_contains($credentials['password'], "\0") || ! $guard->attempt([
            'email' => Str::lower($credentials['email']),
            'password' => $credentials['password'],
            'is_demo' => false,
        ], $request->boolean('remember'))) {
            return back()->withErrors(['email' => 'The email or password was not accepted.'])
                ->onlyInput('email');
        }

        $request->session()->regenerate();
        AccountSignIn::record($request->user(), $request);

        return redirect()->intended(route('dashboard'));
    }

    public function demo(Request $request): RedirectResponse
    {
        abort_unless(config('hackzero.demo'), 404);
        $user = User::createDemo();
        if ($request->input('role') === 'admin') {
            $user->is_staff = true;
            $user->save();
        }
        Auth::login($user);
        $request->session()->regenerate();
        AccountSignIn::record($user, $request);

        return redirect()->route('dashboard');
    }

    public function start(Request $request, User $user, bool $remember): RedirectResponse
    {
        $guard = Auth::guard('web');
        $guard->setRememberDuration(30 * 24 * 60);
        $guard->login($user, $remember);
        $request->session()->regenerate();
        AccountSignIn::record($user, $request);

        return redirect()->intended(route('dashboard'));
    }

    public function destroy(Request $request): RedirectResponse
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('home');
    }
}
