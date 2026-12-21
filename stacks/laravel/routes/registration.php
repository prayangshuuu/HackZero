<?php

use App\Http\Controllers\RegistrationController;
use Illuminate\Support\Facades\Route;

Route::middleware('guest')->group(function (): void {
    Route::view('/register', 'registration.index')->name('register');
    Route::post('/register', [RegistrationController::class, 'store'])->middleware('throttle:8,1,register')->name('register.store');
});
