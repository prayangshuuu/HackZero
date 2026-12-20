<?php

namespace App\Http\Controllers;

use App\Dashboard\Metrics;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

final class RoleDashboardsController
{
    public function index(Request $request, Metrics $metrics): Response
    {
        $user = $request->user();

        return response()->view('dashboards.index', [
            'member' => $metrics->member($user),
            'operator' => $user->is_staff ? $metrics->operator() : null,
        ])->header('Cache-Control', 'private, no-store');
    }
}
