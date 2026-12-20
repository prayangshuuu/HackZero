<?php

namespace Tests;

use App\Models\SystemSetting;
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

    public function test_settings_tabs_show_only_the_selected_controls_and_member_values(): void
    {
        $member = $this->makeUser('settings_member@example.test', false);
        $staff = $this->makeUser('settings_staff@example.test', true);
        $this->get('/dashboard/settings')->assertRedirect(route('login'));

        $this->actingAs($member)->get('/dashboard/settings?tab=general')
            ->assertOk()->assertSee('General Settings')->assertSee('support@hackzero.local')
            ->assertDontSee('name="app_name"', false);
        $this->post('/dashboard/settings', ['tab' => 'branding', 'primary_color' => '#aabbcc'])
            ->assertForbidden();

        $this->actingAs($staff)->get('/dashboard/settings?tab=branding')
            ->assertOk()->assertSee('settings.css')->assertSee('name="primary_color"', false)
            ->assertDontSee('name="app_name"', false);
        $this->get('/dashboard/settings?tab=security')
            ->assertOk()->assertSee('name="allow_demo_access"', false)
            ->assertDontSee('name="primary_color"', false);
        $this->get('/dashboard/settings?tab[]=unknown')->assertOk()->assertSee('General Settings');
    }

    public function test_saving_a_tab_preserves_other_settings_and_returns_to_the_same_tab(): void
    {
        $staff = $this->makeUser('settings_staff@example.test', true);
        $settings = SystemSetting::solo();
        $settings->update(['maintenance_mode' => true, 'webhooks_enabled' => true]);

        $this->actingAs($staff)->post('/dashboard/settings', [
            'tab' => 'branding',
            'tagline' => 'New tagline',
            'primary_color' => '#aabbcc',
            'app_name' => 'Outside the active tab',
        ])->assertRedirect('/dashboard/settings?tab=branding')->assertSessionHas('status', 'Settings saved.');

        $this->assertDatabaseHas('system_settings', [
            'app_name' => 'HackZero',
            'tagline' => 'New tagline',
            'primary_color' => '#aabbcc',
            'maintenance_mode' => true,
            'allow_demo_access' => true,
            'webhooks_enabled' => true,
        ]);

        $this->post('/dashboard/settings', [
            'tab' => 'security',
            'allow_demo_access' => '0',
            'webhooks_enabled' => '1',
        ])->assertRedirect('/dashboard/settings?tab=security');

        $this->assertDatabaseHas('system_settings', [
            'allow_demo_access' => false,
            'webhooks_enabled' => true,
            'maintenance_mode' => true,
            'tagline' => 'New tagline',
        ]);
    }

    public function test_settings_validation_returns_the_form_with_the_unsaved_values(): void
    {
        $staff = $this->makeUser('settings_staff@example.test', true);
        $page = '/dashboard/settings?tab=branding';

        $this->actingAs($staff)->from($page)->post('/dashboard/settings', [
            'tab' => 'branding',
            'tagline' => 'Unsaved tagline',
            'primary_color' => ['invalid'],
        ])->assertRedirect($page)->assertSessionHasErrors('primary_color');

        $this->get($page)->assertOk()->assertSee('Unsaved tagline')->assertSee('aria-invalid="true"', false);
        $this->assertDatabaseHas('system_settings', ['primary_color' => '#0f172a']);
    }

    public function test_existing_full_form_submissions_continue_to_update_all_settings(): void
    {
        $staff = $this->makeUser('settings_staff@example.test', true);

        $this->actingAs($staff)->post('/dashboard/settings', [
            'app_name' => 'HackZero Studio',
            'support_email' => 'support@example.test',
            'tagline' => 'Starter kits',
            'primary_color' => '#abcdef',
            'webhooks_enabled' => '1',
        ])->assertRedirect('/dashboard/settings');

        $this->assertDatabaseHas('system_settings', [
            'app_name' => 'HackZero Studio',
            'support_email' => 'support@example.test',
            'tagline' => 'Starter kits',
            'primary_color' => '#abcdef',
            'maintenance_mode' => false,
            'allow_demo_access' => false,
            'webhooks_enabled' => true,
        ]);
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
