<?php

namespace App\Providers;

use App\Models\AccountSignIn;
use App\Models\User;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\ServiceProvider;
use Laravel\Passkeys\Contracts\PasskeyLoginResponse;
use Laravel\Passkeys\Http\Responses\PasskeyLoginResponse as DefaultLoginResponse;
use Laravel\Passkeys\Passkeys;
use Laravel\Passkeys\PasskeysServiceProvider;

final class PlatformPasskeyServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        Passkeys::ignoreRoutes();
        $this->app->register(PasskeysServiceProvider::class);
        $this->app->extend(PasskeyLoginResponse::class, function (DefaultLoginResponse $response) {
            return new class($response) implements PasskeyLoginResponse
            {
                public function __construct(private readonly DefaultLoginResponse $response) {}

                public function toResponse($request)
                {
                    AccountSignIn::record($request->user(), $request);

                    return $this->response->toResponse($request);
                }
            };
        });
    }

    public function boot(): void
    {
        config(['passkeys.redirect' => '/dashboard']);

        Passkeys::authorizeLoginUsing(function ($request, User $user): bool {
            Auth::guard('web')->setRememberDuration(30 * 24 * 60);

            return ! $user->is_demo;
        });
    }
}
