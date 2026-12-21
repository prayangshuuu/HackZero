<?php

namespace Tests;

use App\Models\ApiToken;
use App\Models\SystemSetting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase;

final class PlatformMaintenanceTest extends TestCase
{
    use RefreshDatabase;

    public function test_maintenance_blocks_members_while_health_and_real_staff_work(): void
    {
        config(['app.key' => 'base64:'.base64_encode(random_bytes(32))]);
        SystemSetting::solo()->update(['maintenance_mode' => true]);
        $member = User::query()->forceCreate(['name' => 'Member', 'email' => 'member@example.test']);
        $staff = User::query()->forceCreate(['name' => 'Staff', 'email' => 'staff@example.test', 'is_staff' => true]);
        [$token] = ApiToken::issue($member);

        $this->get('/')->assertStatus(503)->assertSee('temporarily down');
        $this->get('/health')->assertOk();
        $this->get('/api/v1/health')->assertOk();
        $this->get('/sign-in')->assertOk();
        $this->withToken($token)->getJson('/api/v1/me')->assertStatus(503);
        $this->actingAs($member)->get('/dashboard')->assertStatus(503);
        $this->actingAs($staff)->get('/dashboard/settings')->assertOk();
        $this->delete(route('settings.destroy'), ['confirm' => 1])->assertRedirect(route('settings.index'));
        $this->actingAs($member)->get('/dashboard')->assertOk();
    }
}
