<?php

use App\Http\Controllers\EmailSignInController;
use Illuminate\Support\Facades\Route;

Route::middleware('guest')->group(function (): void {
    Route::get('/sign-in/code', [EmailSignInController::class, 'show'])->name('login.code');
    Route::post('/sign-in/code', [EmailSignInController::class, 'send'])->middleware('throttle:6,1')->name('login.code.send');
    Route::post('/sign-in/code/verify', [EmailSignInController::class, 'verify'])->middleware('throttle:8,1')->name('login.code.verify');
});
