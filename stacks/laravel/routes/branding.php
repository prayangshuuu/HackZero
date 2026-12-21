<?php

use App\Http\Controllers\BrandingController;
use App\Http\Middleware\RequirePlatformStaff;
use Illuminate\Support\Facades\Route;

Route::prefix('dashboard/branding')->name('branding.')->middleware(['auth', RequirePlatformStaff::class])
    ->controller(BrandingController::class)->group(function (): void {
        Route::get('/', 'index')->name('index');
        Route::put('/', 'update')->name('update');
        Route::delete('/', 'destroy')->name('destroy');
    });
