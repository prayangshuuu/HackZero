<?php

use App\Http\Controllers\AiController;
use App\Http\Controllers\AuditLogsController;
use App\Http\Controllers\BillingController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\RoleDashboardsController;
use App\Http\Controllers\SessionController;
use App\Http\Controllers\SupportTicketsController;
use App\Http\Controllers\SystemSettingsController;
use App\Http\Controllers\ToolkitController;
use App\Http\Controllers\WorkspaceController;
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
    Route::get('/dashboard/dashboards', [RoleDashboardsController::class, 'index'])->name('dashboards.index');
    Route::get('/dashboard/settings', [SystemSettingsController::class, 'index'])->name('settings.index');
    Route::post('/dashboard/settings', [SystemSettingsController::class, 'update'])->name('settings.update');
    Route::get('/dashboard/audit-logs', [AuditLogsController::class, 'index'])->name('audit_logs.index');
    Route::get('/dashboard/support', [SupportTicketsController::class, 'index'])->name('support.index');
    Route::post('/dashboard/support', [SupportTicketsController::class, 'store'])->name('support.store');
    Route::post('/dashboard/support/{id}', [SupportTicketsController::class, 'update'])->whereNumber('id')->name('support.update');
    Route::prefix('dashboard/workspace')->name('workspace.')->where(['id' => '[0-9]{1,18}'])->group(function (): void {
        Route::get('/', [WorkspaceController::class, 'index'])->name('index');
        Route::post('/projects', [WorkspaceController::class, 'createProject'])->name('projects.create');
        Route::get('/projects/{id}', [WorkspaceController::class, 'editProject'])->name('projects.edit');
        Route::put('/projects/{id}', [WorkspaceController::class, 'updateProject'])->name('projects.update');
        Route::delete('/projects/{id}', [WorkspaceController::class, 'deleteProject'])->name('projects.delete');
        Route::post('/files', [WorkspaceController::class, 'upload'])->name('files.upload');
        Route::get('/files/{id}', [WorkspaceController::class, 'download'])->name('files.download');
        Route::delete('/files/{id}', [WorkspaceController::class, 'deleteFile'])->name('files.delete');
        Route::post('/email', [WorkspaceController::class, 'email'])->middleware('throttle:8,1')->name('email');
        Route::post('/notifications/read', [WorkspaceController::class, 'markRead'])->name('notifications.read');
    });
    Route::match(['get', 'post'], '/dashboard/ai', [AiController::class, 'index'])->name('ai.index');
    Route::match(['get', 'post'], '/dashboard/billing', [BillingController::class, 'index'])->name('billing.index');
    Route::prefix('dashboard/tools')->name('toolkit.')->where(['id' => '[0-9]{1,18}'])->group(function (): void {
        Route::get('/', [ToolkitController::class, 'index'])->name('index');
        Route::get('/tasks', [ToolkitController::class, 'taskList'])->name('tasks');
        Route::post('/tasks', [ToolkitController::class, 'createTask'])->name('tasks.create');
        Route::post('/tasks/{id}', [ToolkitController::class, 'taskAction'])->name('tasks.action');
        Route::match(['get', 'post'], '/text', [ToolkitController::class, 'text'])->name('text');
    });
});

require __DIR__.'/account_webhooks.php';
require __DIR__.'/auth.php';
