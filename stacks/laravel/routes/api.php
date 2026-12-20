<?php

use App\Http\Controllers\Api\AiApiController;
use App\Http\Controllers\Api\AuditLogsApiController;
use App\Http\Controllers\Api\BillingApiController;
use App\Http\Controllers\Api\DashboardsApiController;
use App\Http\Controllers\Api\SupportTicketsApiController;
use App\Http\Controllers\Api\SystemSettingsApiController;
use App\Http\Controllers\Api\TokenController;
use App\Http\Controllers\Api\ToolkitApiController;
use App\Http\Controllers\Api\WorkspaceApiController;
use App\Http\Middleware\AuthenticateApiToken;
use Illuminate\Support\Facades\Route;

Route::get('/health', fn () => response()->json(['status' => 'ok']));

Route::post('/auth/token', [TokenController::class, 'store'])->middleware('throttle:10,1');
Route::middleware(AuthenticateApiToken::class)->group(function (): void {
    Route::delete('/auth/token', [TokenController::class, 'destroy']);
    Route::get('/me', [TokenController::class, 'me']);

    // dashboards
    Route::get('/dashboards/user', [DashboardsApiController::class, 'user']);
    Route::get('/dashboards/admin', [DashboardsApiController::class, 'admin']);

    // system-settings
    Route::get('/settings', [SystemSettingsApiController::class, 'show']);
    Route::patch('/settings', [SystemSettingsApiController::class, 'update']);

    // audit-logs
    Route::get('/audit-logs', [AuditLogsApiController::class, 'index']);
    Route::get('/audit-logs/{id}', [AuditLogsApiController::class, 'show'])->whereNumber('id');

    // support-tickets
    Route::get('/support-tickets', [SupportTicketsApiController::class, 'index']);
    Route::post('/support-tickets', [SupportTicketsApiController::class, 'store']);
    Route::get('/support-tickets/{id}', [SupportTicketsApiController::class, 'show'])->whereNumber('id');
    Route::patch('/support-tickets/{id}', [SupportTicketsApiController::class, 'update'])->whereNumber('id');

    // workspace
    Route::get('/workspace/projects', [WorkspaceApiController::class, 'projects']);
    Route::post('/workspace/projects', [WorkspaceApiController::class, 'createProject']);
    Route::delete('/workspace/projects/{id}', [WorkspaceApiController::class, 'deleteProject'])->whereNumber('id');
    Route::get('/workspace/notifications', [WorkspaceApiController::class, 'notifications']);
    Route::post('/workspace/notifications/read', [WorkspaceApiController::class, 'markRead']);

    // toolkit
    Route::get('/toolkit/tasks', [ToolkitApiController::class, 'tasks']);
    Route::post('/toolkit/tasks', [ToolkitApiController::class, 'createTask']);
    Route::patch('/toolkit/tasks/{id}', [ToolkitApiController::class, 'updateTask'])->whereNumber('id');
    Route::delete('/toolkit/tasks/{id}', [ToolkitApiController::class, 'deleteTask'])->whereNumber('id');
    Route::post('/toolkit/text/inspect', [ToolkitApiController::class, 'inspectText']);

    // ai
    Route::get('/ai/config', [AiApiController::class, 'config']);
    Route::put('/ai/config', [AiApiController::class, 'updateConfig']);
    Route::get('/ai/documents', [AiApiController::class, 'documents']);
    Route::post('/ai/documents', [AiApiController::class, 'storeDocument']);
    Route::delete('/ai/documents/{id}', [AiApiController::class, 'deleteDocument']);
    Route::post('/ai/query', [AiApiController::class, 'query']);

    // billing
    Route::get('/billing/plans', [BillingApiController::class, 'plans']);
    Route::get('/billing/subscription', [BillingApiController::class, 'subscription']);
    Route::post('/billing/subscription', [BillingApiController::class, 'subscribe']);
    Route::get('/billing/invoices', [BillingApiController::class, 'invoices']);
    Route::get('/billing/invoices/{id}', [BillingApiController::class, 'showInvoice']);
});
