<?php

use App\Http\Controllers\AccountWebhookController;
use Illuminate\Support\Facades\Route;

Route::middleware('auth')->prefix('profile/webhooks')->name('webhooks.')->group(function (): void {
    Route::get('/', [AccountWebhookController::class, 'index'])->name('index');
    Route::post('/', [AccountWebhookController::class, 'store'])->middleware('throttle:10,1,webhooks-create')->name('store');

    Route::where(['webhook' => '[0-9]{1,18}'])->group(function (): void {
        Route::patch('/{webhook}', [AccountWebhookController::class, 'update'])->name('update');
        Route::delete('/{webhook}', [AccountWebhookController::class, 'destroy'])->name('destroy');
        Route::post('/{webhook}/regenerate-secret', [AccountWebhookController::class, 'regenerate'])->name('regenerate');
        Route::middleware('throttle:5,1,webhooks-send')->group(function (): void {
            Route::post('/{webhook}/ping', [AccountWebhookController::class, 'ping'])->name('ping');
            Route::post('/{webhook}/deliver', [AccountWebhookController::class, 'deliver'])->name('deliver');
        });
    });
});
