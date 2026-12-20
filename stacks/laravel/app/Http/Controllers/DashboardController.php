<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Http\Response;

final class DashboardController
{
    public function index(): Response
    {
        return response()->view('dashboard.index')->header('Cache-Control', 'private, no-store');
    }

    public function operator(Request $request): Response
    {
        abort_unless($request->user()->is_staff, 403);

        return response()->view('dashboard.operator')->header('Cache-Control', 'private, no-store');
    }
}
