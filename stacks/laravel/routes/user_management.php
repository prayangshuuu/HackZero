<?php

use App\Http\Controllers\UserManagementController;
use App\Http\Middleware\RequirePlatformStaff;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', RequirePlatformStaff::class])->group(function (): void {
    Route::resource('/dashboard/users', UserManagementController::class)->parameters(['users' => 'user']);
});
