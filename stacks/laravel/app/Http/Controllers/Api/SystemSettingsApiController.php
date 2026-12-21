<?php

namespace App\Http\Controllers\Api;

use App\Http\Api\ApiError;
use App\Models\SystemSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

final class SystemSettingsApiController
{
    public function show(): JsonResponse
    {
        return response()->json(['settings' => SystemSetting::solo()->toPayload()]);
    }

    public function update(Request $request): JsonResponse
    {
        if (! $request->user()->is_staff || $request->user()->is_demo) {
            throw new ApiError(403, 'forbidden', 'Admin access is required.');
        }

        $data = $request->validate([
            'appName' => ['sometimes', 'string', 'min:1', 'max:80'],
            'tagline' => ['sometimes', 'string', 'max:160'],
            'primaryColor' => ['sometimes', 'regex:/^#[0-9a-fA-F]{6}$/'],
            'supportEmail' => ['sometimes', 'string', 'max:254'],
            'maintenanceMode' => ['sometimes', 'boolean'],
            'allowDemoAccess' => ['sometimes', 'boolean'],
            'integrations' => ['sometimes', 'array'],
            'integrations.webhooksEnabled' => ['sometimes', 'boolean'],
            'integrations.webhookUrl' => ['sometimes', 'string', 'max:300'],
            'integrations.emailNotifications' => ['sometimes', 'boolean'],
            'integrations.aiAssistantEnabled' => ['sometimes', 'boolean'],
        ]);

        $obj = SystemSetting::solo();
        if (array_key_exists('appName', $data)) {
            $obj->app_name = trim($data['appName']);
        }
        if (array_key_exists('tagline', $data)) {
            $obj->tagline = trim($data['tagline']);
        }
        if (array_key_exists('primaryColor', $data)) {
            $obj->primary_color = $data['primaryColor'];
        }
        if (array_key_exists('supportEmail', $data)) {
            $obj->support_email = trim($data['supportEmail']);
        }
        if (array_key_exists('maintenanceMode', $data)) {
            $obj->maintenance_mode = (bool) $data['maintenanceMode'];
        }
        if (array_key_exists('allowDemoAccess', $data)) {
            $obj->allow_demo_access = (bool) $data['allowDemoAccess'];
        }
        if (array_key_exists('integrations', $data)) {
            $integ = $data['integrations'];
            if (array_key_exists('webhooksEnabled', $integ)) {
                $obj->webhooks_enabled = (bool) $integ['webhooksEnabled'];
            }
            if (array_key_exists('webhookUrl', $integ)) {
                $obj->webhook_url = trim((string) $integ['webhookUrl']);
            }
            if (array_key_exists('emailNotifications', $integ)) {
                $obj->email_notifications = (bool) $integ['emailNotifications'];
            }
            if (array_key_exists('aiAssistantEnabled', $integ)) {
                $obj->ai_assistant_enabled = (bool) $integ['aiAssistantEnabled'];
            }
        }
        $obj->save();

        if (Schema::hasTable('audit_logs')) {
            DB::table('audit_logs')->insert([
                'actor_id' => (string) $request->user()->id,
                'actor_name' => $request->user()->name,
                'actor_role' => $request->user()->is_staff ? 'admin' : 'user',
                'action' => 'settings.updated',
                'resource_type' => 'system_settings',
                'resource_id' => '1',
                'summary' => 'Updated platform system settings',
                'changes' => json_encode($data),
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        return response()->json(['settings' => $obj->toPayload()]);
    }
}
