<?php

namespace Tests;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase;
use Illuminate\Support\Facades\Hash;

final class SystemSettingsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['app.key' => 'base64:'.base64_encode(random_bytes(32))]);
    }

    private function makeUser(string $email, bool $isStaff): User
    {
        $user = new User;
        $user->forceFill([
            'name' => $isStaff ? 'Staff' : 'Member',
            'email' => $email,
            'password' => Hash::make('password'),
            'is_staff' => $isStaff,
            'is_demo' => false,
        ])->save();

        return $user;
    }

    public function test_system_settings_api_read_and_admin_update(): void
    {
        $member = $this->makeUser('member_s@example.test', false);
        $staff = $this->makeUser('staff_s@example.test', true);

        $memberTok = $this->postJson('/api/v1/auth/token', [
            'intent' => 'password',
            'login' => $member->email,
            'password' => 'password',
        ])->json('token');

        $staffTok = $this->postJson('/api/v1/auth/token', [
            'intent' => 'password',
            'login' => $staff->email,
            'password' => 'password',
        ])->json('token');

        $this->withToken($memberTok)
            ->getJson('/api/v1/settings')
            ->assertOk()
            ->assertJsonPath('settings.appName', 'HackZero');

        $this->withToken($memberTok)
            ->patchJson('/api/v1/settings', ['appName' => 'Nope'])
            ->assertStatus(403);

        $this->withToken($staffTok)
            ->patchJson('/api/v1/settings', [
                'appName' => 'HackZero Pro',
                'maintenanceMode' => true,
                'integrations' => ['webhooksEnabled' => true],
            ])
            ->assertOk()
            ->assertJsonPath('settings.appName', 'HackZero Pro')
            ->assertJsonPath('settings.maintenanceMode', true)
            ->assertJsonPath('settings.integrations.webhooksEnabled', true);
    }
}
