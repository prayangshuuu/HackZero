<?php

namespace Tests;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase;
use Illuminate\Support\Facades\Schema;
use PHPUnit\Framework\Attributes\DataProvider;

final class RetiredKitsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['app.key' => 'base64:'.base64_encode(random_bytes(32))]);
    }

    public static function retiredEndpoints(): array
    {
        return [
            ['GET', '/dashboard/tools'],
            ['GET', '/dashboard/tools/tasks'],
            ['GET', '/dashboard/tools/text'],
            ['GET', '/dashboard/dashboards'],
            ['GET', '/dashboard/workspace'],
            ['GET', '/dashboard/billing'],
            ['GET', '/api/v1/billing/plans'],
            ['POST', '/dashboard/workspace/projects'],
            ['GET', '/dashboard/workspace/files/1'],
            ['POST', '/dashboard/workspace/notifications/read'],
            ['GET', '/api/v1/dashboards/user'],
            ['GET', '/api/v1/dashboards/admin'],
            ['GET', '/api/v1/workspace/projects'],
            ['GET', '/api/v1/workspace/notifications'],
            ['GET', '/api/v1/toolkit/tasks'],
            ['POST', '/api/v1/toolkit/text/inspect'],
        ];
    }

    #[DataProvider('retiredEndpoints')]
    public function test_retired_endpoint_returns_not_found(string $method, string $path): void
    {
        $this->call($method, $path)->assertNotFound();
    }

    public function test_signed_in_dashboards_omit_retired_features(): void
    {
        $account = User::createDemo();

        $this->actingAs($account)->get('/dashboard')->assertOk()
            ->assertSee('Account overview')->assertDontSee('Projects, files and notifications')
            ->assertDontSee('Workspace tools')->assertDontSee('Role dashboards');

        $account->is_staff = true;
        $account->save();
        $this->actingAs($account)->get('/dashboard/operator')->assertOk()
            ->assertSee('Admin dashboard')->assertDontSee('Total projects')
            ->assertDontSee('Workspace tools')->assertDontSee('Role dashboards');

        foreach (['workspace_projects', 'workspace_files', 'workspace_notifications', 'toolkit_tasks'] as $table) {
            $this->assertFalse(Schema::hasTable($table));
        }
    }
}
