<?php

use App\Http\Controllers\ReferralController;
use Illuminate\Support\Facades\Route;

Route::get('/r/{code}', [ReferralController::class, 'join'])->where('code', '[A-Za-z0-9]{24}')
    ->middleware(['guest', 'throttle:30,1'])->name('referrals.join');

Route::prefix('dashboard/referrals')->name('referrals.')->middleware('auth')
    ->controller(ReferralController::class)->group(function (): void {
        Route::get('/', 'index')->name('index');
        Route::post('/', 'store')->middleware('throttle:12,1')->name('store');
        Route::patch('/{id}', 'update')->whereNumber('id')->name('update');
        Route::delete('/{id}', 'destroy')->whereNumber('id')->name('destroy');
    });
