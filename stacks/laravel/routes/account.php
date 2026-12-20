<?php

use App\Http\Controllers\AccountSettingsController;
use Illuminate\Support\Facades\Route;

Route::prefix('profile')->name('profile.')->controller(AccountSettingsController::class)->group(function (): void {
    Route::get('/', 'edit')->name('edit');
    Route::get('/security', 'security')->name('security');
    Route::get('/photo', 'photo')->name('photo.show');

    Route::middleware('throttle:12,1,profile')->group(function (): void {
        Route::patch('/', 'update')->name('update');
        Route::put('/password', 'updatePassword')->name('password.update');
        Route::delete('/security/sessions', 'destroyOtherSessions')->name('sessions.destroy');
        Route::patch('/photo', 'updatePhoto')->name('photo.update');
        Route::delete('/photo', 'destroyPhoto')->name('photo.destroy');
        Route::post('/export', 'export')->name('export');
        Route::delete('/', 'destroy')->name('destroy');
    });
});
