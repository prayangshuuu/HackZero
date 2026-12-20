<?php

namespace App\Http\Controllers;

use App\Models\SystemSetting;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\View\View;

final class SystemSettingsController
{
    public function index(): View
    {
        return view('settings.index', ['settingsObj' => SystemSetting::solo()]);
    }

    public function update(Request $request): RedirectResponse
    {
        if (! $request->user()->is_staff) {
            abort(403, 'Staff access required.');
        }

        $data = $request->validate([
            'app_name' => ['required', 'string', 'max:80'],
            'tagline' => ['nullable', 'string', 'max:160'],
            'primary_color' => ['required', 'regex:/^#[0-9a-fA-F]{6}$/'],
            'support_email' => ['nullable', 'email', 'max:254'],
        ]);

        $obj = SystemSetting::solo();
        $obj->update([
            'app_name' => trim($data['app_name']),
            'tagline' => trim((string) ($data['tagline'] ?? '')),
            'primary_color' => $data['primary_color'],
            'support_email' => trim((string) ($data['support_email'] ?? $obj->support_email)),
            'maintenance_mode' => $request->boolean('maintenance_mode'),
            'allow_demo_access' => $request->boolean('allow_demo_access'),
            'webhooks_enabled' => $request->boolean('webhooks_enabled'),
        ]);

        if (Schema::hasTable('audit_logs')) {
            DB::table('audit_logs')->insert([
                'actor_id' => (string) $request->user()->id,
                'actor_name' => $request->user()->name,
                'actor_role' => $request->user()->is_staff ? 'admin' : 'user',
                'action' => 'settings.updated',
                'resource_type' => 'system_settings',
                'resource_id' => '1',
                'summary' => 'Updated platform system settings',
                'changes' => json_encode(['appName' => $obj->app_name]),
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        return redirect()->route('settings.index');
    }
}
