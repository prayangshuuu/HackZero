<?php

use App\Http\Controllers\ApiTokenWebController;
use Illuminate\Support\Facades\Route;

Route::get('/profile/api-tokens', [ApiTokenWebController::class, 'index'])->name('api-tokens.index');
Route::post('/profile/api-tokens', [ApiTokenWebController::class, 'store'])->middleware('throttle:8,1,api-token-create')->name('api-tokens.store');
Route::patch('/profile/api-tokens/{token}', [ApiTokenWebController::class, 'update'])->where('token', '[0-9]{1,18}')->name('api-tokens.update');
Route::delete('/profile/api-tokens/{token}', [ApiTokenWebController::class, 'destroy'])->where('token', '[0-9]{1,18}')->name('api-tokens.destroy');
