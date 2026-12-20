<?php

use App\Http\Controllers\AccountRecoveryController;
use App\Http\Controllers\EmailSignInController;
use Illuminate\Support\Facades\Route;

Route::middleware('guest')->group(function (): void {
    Route::view('/forgot-password', 'auth.forgot-password')->name('password.request');
    Route::post('/forgot-password', [AccountRecoveryController::class, 'sendResetLink'])->middleware('throttle:6,1')->name('password.email');
    Route::get('/reset-password/{token}', [AccountRecoveryController::class, 'resetForm'])->name('password.reset');
    Route::post('/reset-password', [AccountRecoveryController::class, 'reset'])->middleware('throttle:8,1')->name('password.store');
    Route::get('/sign-in/code', [EmailSignInController::class, 'show'])->name('login.code');
    Route::post('/sign-in/code', [EmailSignInController::class, 'send'])->middleware('throttle:6,1')->name('login.code.send');
    Route::post('/sign-in/code/verify', [EmailSignInController::class, 'verify'])->middleware('throttle:8,1')->name('login.code.verify');
});

Route::middleware('auth')->group(function (): void {
    Route::view('/confirm-password', 'auth.confirm-password')->name('password.confirm');
    Route::post('/confirm-password', [AccountRecoveryController::class, 'confirm'])->middleware('throttle:8,1')->name('password.confirm.store');
    Route::get('/verify-email', [AccountRecoveryController::class, 'verificationNotice'])->middleware('password.confirm')->name('verification.notice');
    Route::post('/email/verification-notification', [AccountRecoveryController::class, 'sendVerification'])->middleware('password.confirm', 'throttle:6,1')->name('verification.send');
    Route::get('/verify-email/{id}/{hash}', [AccountRecoveryController::class, 'verify'])->middleware('signed', 'throttle:6,1')->name('verification.verify');
});
