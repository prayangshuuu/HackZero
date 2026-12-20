<?php

use App\Http\Controllers\DashboardController;
use App\Http\Controllers\SessionController;
use Illuminate\Foundation\Http\Middleware\PreventRequestForgery;
use Illuminate\Session\Middleware\StartSession;
use Illuminate\Support\Facades\Route;
use Illuminate\View\Middleware\ShareErrorsFromSession;

Route::view('/', 'home')->name('home');
Route::get('/health', fn () => response()->json(['status' => 'ok']))->withoutMiddleware([
    StartSession::class,
    ShareErrorsFromSession::class,
    PreventRequestForgery::class,
]);

Route::middleware('guest')->group(function (): void {
    Route::view('/sign-in', 'auth.login')->name('login');
    Route::post('/sign-in', [SessionController::class, 'store'])->middleware('throttle:8,1')->name('login.store');
    Route::post('/demo', [SessionController::class, 'demo'])->middleware('throttle:8,1')->name('demo');
});

Route::middleware('auth')->group(function (): void {
    Route::post('/sign-out', [SessionController::class, 'destroy'])->name('logout');
    Route::get('/dashboard', [DashboardController::class, 'index'])->name('dashboard');
    Route::get('/dashboard/operator', [DashboardController::class, 'operator'])->name('operator');
});
