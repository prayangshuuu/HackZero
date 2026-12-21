<?php

use App\Http\Controllers\AiController;
use App\Http\Controllers\AuditLogsController;
use App\Http\Controllers\BillingController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\SessionController;
use App\Http\Controllers\SupportTicketsController;
use App\Http\Controllers\SystemSettingsController;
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
    Route::view('/register', 'auth.register')->name('register');
    Route::post('/register', [SessionController::class, 'register'])->middleware('throttle:8,1,register')->name('register.store');
    Route::post('/demo', [SessionController::class, 'demo'])->middleware('throttle:8,1')->name('demo');
});

Route::middleware('auth')->group(function (): void {
    Route::post('/sign-out', [SessionController::class, 'destroy'])->name('logout');
    Route::get('/dashboard', [DashboardController::class, 'index'])->name('dashboard');
    Route::get('/dashboard/operator', [DashboardController::class, 'operator'])->name('operator');
    require __DIR__.'/account.php';
    require __DIR__.'/api_tokens_web.php';
    Route::get('/dashboard/settings', [SystemSettingsController::class, 'index'])->name('settings.index');
    Route::post('/dashboard/settings', [SystemSettingsController::class, 'update'])->name('settings.update');
    Route::delete('/dashboard/settings', [SystemSettingsController::class, 'destroy'])->name('settings.destroy');
    Route::get('/dashboard/audit-logs', [AuditLogsController::class, 'index'])->name('audit_logs.index');
    Route::get('/dashboard/support', [SupportTicketsController::class, 'index'])->name('support.index');
    Route::post('/dashboard/support', [SupportTicketsController::class, 'store'])->name('support.store');
    Route::post('/dashboard/support/{id}', [SupportTicketsController::class, 'update'])->whereNumber('id')->name('support.update');
    Route::get('/dashboard/support/{id}', [SupportTicketsController::class, 'show'])->whereNumber('id')->name('support.show');
    Route::patch('/dashboard/support/{id}', [SupportTicketsController::class, 'editContent'])->whereNumber('id')->name('support.content');
    Route::delete('/dashboard/support/{id}', [SupportTicketsController::class, 'destroy'])->whereNumber('id')->name('support.destroy');
    Route::match(['get', 'post'], '/dashboard/ai', [AiController::class, 'index'])->name('ai.index');
    Route::match(['get', 'post'], '/dashboard/billing', [BillingController::class, 'index'])->name('billing.index');
});

require __DIR__.'/account_webhooks.php';
require __DIR__.'/auth.php';
require __DIR__.'/user_management.php';
require __DIR__.'/help.php';
require __DIR__.'/referrals.php';
require __DIR__.'/branding.php';
require __DIR__.'/passkeys.php';
require __DIR__.'/email_sign_in.php';
