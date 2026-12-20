<?php

namespace App\Http\Controllers;

use App\Dashboard\Metrics;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

final class DashboardController
{
    public function index(Request $request, Metrics $metrics): Response
    {
        $user = $request->user();
        if ($user->is_staff) {
            return $this->operator($request, $metrics);
        }

        return response()->view('dashboard.index', [
            'member' => $metrics->member($user),
            'recentProjects' => $metrics->recentProjects($user),
        ])->header('Cache-Control', 'private, no-store');
    }

    public function operator(Request $request, Metrics $metrics): Response
    {
        abort_unless($request->user()->is_staff, 403);

        return response()->view('dashboard.operator', [
            'operator' => $metrics->operator(),
        ])->header('Cache-Control', 'private, no-store');
    }
}
