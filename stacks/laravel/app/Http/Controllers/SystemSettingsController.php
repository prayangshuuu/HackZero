<?php

namespace App\Http\Controllers;

use App\Models\SystemSetting;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\Rule;
use Illuminate\View\View;

final class SystemSettingsController
{
    private const TABS = [
        'general' => 'General',
        'branding' => 'Branding',
        'security' => 'Security & Integrations',
    ];

    private const FIELDS = [
        'general' => [
            'app_name' => ['required', 'string', 'max:80'],
            'support_email' => ['nullable', 'email', 'max:254'],
            'maintenance_mode' => ['sometimes', 'boolean'],
        ],
        'branding' => [
            'tagline' => ['nullable', 'string', 'max:160'],
            'primary_color' => ['required', 'regex:/^#[0-9a-fA-F]{6}$/'],
        ],
        'security' => [
            'allow_demo_access' => ['sometimes', 'boolean'],
            'webhooks_enabled' => ['sometimes', 'boolean'],
        ],
    ];

    public function index(Request $request): View
    {
        $tab = $request->query('tab');

        return view('settings.index', [
            'settingsObj' => SystemSetting::solo(),
            'tabs' => self::TABS,
            'tab' => is_string($tab) && isset(self::TABS[$tab]) ? $tab : 'general',
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        abort_unless($request->user()->is_staff && ! $request->user()->is_demo, 403, 'Staff access required.');

        $selection = $request->validate(['tab' => ['sometimes', 'required', 'string', Rule::in(array_keys(self::TABS))]]);
        $tab = $selection['tab'] ?? null;

        // Submissions without a tab continue to update the original full settings form.
        $rules = $tab === null ? array_merge(...array_values(self::FIELDS)) : self::FIELDS[$tab];
        $data = $request->validate($rules);

        foreach (array_intersect(['maintenance_mode', 'allow_demo_access', 'webhooks_enabled'], array_keys($rules)) as $field) {
            $data[$field] = $request->boolean($field);
        }

        if (array_key_exists('tagline', $rules)) {
            $data['tagline'] = $data['tagline'] ?? '';
        }

        if (($data['support_email'] ?? null) === null) {
            unset($data['support_email']);
        }

        $obj = SystemSetting::solo();
        DB::transaction(function () use ($request, $obj, $data): void {
            $obj->update($data);

            if (Schema::hasTable('audit_logs')) {
                DB::table('audit_logs')->insert([
                    'actor_id' => (string) $request->user()->id,
                    'actor_name' => $request->user()->name,
                    'actor_role' => 'admin',
                    'action' => 'settings.updated',
                    'resource_type' => 'system_settings',
                    'resource_id' => '1',
                    'summary' => 'Updated platform system settings',
                    'changes' => json_encode(['appName' => $obj->app_name]),
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        });

        return redirect()->route('settings.index', $tab === null ? [] : ['tab' => $tab])
            ->with('status', 'Settings saved.');
    }

    public function destroy(Request $request): RedirectResponse
    {
        abort_unless($request->user()->is_staff && ! $request->user()->is_demo, 403);
        $request->validate(['confirm' => ['accepted']]);
        SystemSetting::query()->whereKey(1)->delete();

        return to_route('settings.index')->with('status', 'Default settings restored.');
    }
}
