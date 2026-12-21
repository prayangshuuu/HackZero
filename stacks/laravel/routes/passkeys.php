<?php

use App\Http\Controllers\PasskeySettingsController;
use App\Http\Middleware\RequirePermanentAccount;
use Illuminate\Support\Facades\Route;
use Laravel\Passkeys\Http\Controllers\PasskeyLoginController;
use Laravel\Passkeys\Http\Controllers\PasskeyRegistrationController;

Route::middleware(['guest', 'throttle:10,1,passkey-login'])->group(function (): void {
    Route::get('/sign-in/passkeys/options', [PasskeyLoginController::class, 'index'])->name('login.passkey.options');
    Route::post('/sign-in/passkeys', [PasskeyLoginController::class, 'store'])->name('login.passkey.store');
});

Route::prefix('profile/passkeys')->name('passkeys.')
    ->middleware(['auth', RequirePermanentAccount::class, 'password.confirm', 'throttle:20,1,passkeys'])
    ->group(function (): void {
        Route::get('/', [PasskeySettingsController::class, 'index'])->name('index');
        Route::get('/options', [PasskeyRegistrationController::class, 'index'])->name('options');
        Route::post('/', [PasskeyRegistrationController::class, 'store'])->name('store');
        Route::patch('/{id}', [PasskeySettingsController::class, 'update'])->whereNumber('id')->name('update');
        Route::delete('/{passkey}', [PasskeyRegistrationController::class, 'destroy'])->whereNumber('passkey')->name('destroy');
    });
