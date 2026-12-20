<?php

namespace Tests;

use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase;
use Illuminate\Support\Facades\Hash;

final class AuditLogsTest extends TestCase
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

    public function test_audit_logs_api_admin_only(): void
    {
        $member = $this->makeUser('member_a@example.test', false);
        $staff = $this->makeUser('staff_a@example.test', true);

        $entry = AuditLog::query()->create([
            'actor_id' => (string) $staff->id,
            'actor_name' => $staff->name,
            'actor_role' => 'admin',
            'action' => 'settings.updated',
            'resource_type' => 'system_settings',
            'resource_id' => '1',
            'summary' => 'Updated settings',
            'changes' => ['appName' => 'HackZero'],
        ]);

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
            ->getJson('/api/v1/audit-logs')
            ->assertStatus(403);

        $this->withToken($staffTok)
            ->getJson('/api/v1/audit-logs')
            ->assertOk()
            ->assertJsonCount(1, 'logs');

        $this->withToken($staffTok)
            ->getJson('/api/v1/audit-logs/'.$entry->id)
            ->assertOk()
            ->assertJsonPath('log.action', 'settings.updated');
    }
}
