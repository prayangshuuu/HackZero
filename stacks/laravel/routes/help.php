<?php

use App\Http\Controllers\HelpController;
use App\Http\Middleware\RequirePlatformStaff;
use Illuminate\Support\Facades\Route;

Route::get('/help', [HelpController::class, 'browse'])->name('help.index');
Route::get('/help/{article}', [HelpController::class, 'read'])->whereNumber('article')->name('help.show');

Route::prefix('dashboard/help')->name('help.manage.')->middleware(['auth', RequirePlatformStaff::class])
    ->controller(HelpController::class)->group(function (): void {
        Route::get('/', 'index')->name('index');
        Route::get('/create', 'create')->name('create');
        Route::post('/', 'store')->name('store');
        Route::get('/{article}/edit', 'edit')->whereNumber('article')->name('edit');
        Route::put('/{article}', 'update')->whereNumber('article')->name('update');
        Route::delete('/{article}', 'destroy')->whereNumber('article')->name('destroy');
    });
