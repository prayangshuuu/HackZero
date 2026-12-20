<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SystemSetting extends Model
{
    protected $fillable = [
        'app_name',
        'tagline',
        'primary_color',
        'support_email',
        'maintenance_mode',
        'allow_demo_access',
        'webhooks_enabled',
        'webhook_url',
        'email_notifications',
        'ai_assistant_enabled',
    ];

    protected function casts(): array
    {
        return [
            'maintenance_mode' => 'boolean',
            'allow_demo_access' => 'boolean',
            'webhooks_enabled' => 'boolean',
            'email_notifications' => 'boolean',
            'ai_assistant_enabled' => 'boolean',
        ];
    }

    public static function solo(): self
    {
        return self::query()->firstOrCreate(['id' => 1], [
            'app_name' => 'HackZero',
            'tagline' => 'Hackathon starter kit',
            'primary_color' => '#0f172a',
            'support_email' => 'support@hackzero.local',
            'maintenance_mode' => false,
            'allow_demo_access' => true,
            'webhooks_enabled' => false,
            'webhook_url' => '',
            'email_notifications' => true,
            'ai_assistant_enabled' => true,
        ]);
    }

    /** @return array<string, mixed> */
    public function toPayload(): array
    {
        return [
            'appName' => $this->app_name,
            'tagline' => $this->tagline,
            'primaryColor' => $this->primary_color,
            'supportEmail' => $this->support_email,
            'maintenanceMode' => (bool) $this->maintenance_mode,
            'allowDemoAccess' => (bool) $this->allow_demo_access,
            'integrations' => [
                'webhooksEnabled' => (bool) $this->webhooks_enabled,
                'webhookUrl' => (string) $this->webhook_url,
                'emailNotifications' => (bool) $this->email_notifications,
                'aiAssistantEnabled' => (bool) $this->ai_assistant_enabled,
            ],
            'updatedAt' => ($this->updated_at ?? now())->utc()->format('Y-m-d\TH:i:s\Z'),
        ];
    }
}
