<?php

use App\Http\Controllers\Api\AiApiController;
use App\Http\Controllers\Api\AuditLogsApiController;
use App\Http\Controllers\Api\BillingApiController;
use App\Http\Controllers\Api\SupportTicketsApiController;
use App\Http\Controllers\Api\SystemSettingsApiController;
use App\Http\Controllers\Api\TokenController;
use App\Http\Middleware\AuthenticateApiToken;
use App\Http\Middleware\PlatformMaintenance;
use Illuminate\Support\Facades\Route;

Route::get('/health', fn () => response()->json(['status' => 'ok']));

Route::post('/auth/token', [TokenController::class, 'store'])->middleware('throttle:10,1');
Route::middleware([AuthenticateApiToken::class, PlatformMaintenance::class])->group(function (): void {
    Route::delete('/auth/token', [TokenController::class, 'destroy']);
    Route::get('/me', [TokenController::class, 'me']);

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
