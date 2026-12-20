<?php

namespace Tests;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase;
use Illuminate\Support\Facades\Hash;

final class DashboardsTest extends TestCase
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

    public function test_role_based_dashboards_api(): void
    {
        $member = $this->makeUser('member@example.test', false);
        $staff = $this->makeUser('staff@example.test', true);

        $memberTok = $this->postJson('/api/v1/auth/token', [
            'intent' => 'password',
            'login' => $member->email,
            'password' => 'password',
        ])->json('token');

        $this->withToken($memberTok)
            ->getJson('/api/v1/dashboards/user')
            ->assertOk()
            ->assertJsonPath('role', 'user');

        $this->withToken($memberTok)
            ->getJson('/api/v1/dashboards/admin')
            ->assertStatus(403);

        $staffTok = $this->postJson('/api/v1/auth/token', [
            'intent' => 'password',
            'login' => $staff->email,
            'password' => 'password',
        ])->json('token');

        $this->withToken($staffTok)
            ->getJson('/api/v1/dashboards/admin')
            ->assertOk()
            ->assertJsonPath('role', 'admin');
    }
}
