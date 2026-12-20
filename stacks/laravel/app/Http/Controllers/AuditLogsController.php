<?php

namespace App\Http\Controllers;

use App\Models\AuditLog;
use Illuminate\Http\Request;
use Illuminate\View\View;

final class AuditLogsController
{
    public function index(Request $request): View
    {
        if (! $request->user()->is_staff) {
            abort(403, 'Staff access required.');
        }

        return view('audit_logs.index', [
            'logs' => AuditLog::query()->orderByDesc('id')->limit(50)->get(),
        ]);
    }
}
