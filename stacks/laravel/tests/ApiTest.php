<?php

namespace Tests;

use Illuminate\Foundation\Testing\TestCase;

final class ApiTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        config(['app.key' => 'base64:'.base64_encode(random_bytes(32))]);
    }

    public function test_api_health_exposes_only_status(): void
    {
        $this->getJson('/api/v1/health')->assertOk()->assertExactJson(['status' => 'ok']);
        $this->getJson('/api/v1/health', ['Authorization' => 'Bearer bogus'])->assertOk();
    }

    public function test_api_errors_use_the_contract_format(): void
    {
        $this->getJson('/api/v1/unknown')->assertNotFound()
            ->assertExactJson(['error' => ['code' => 'not_found', 'message' => 'Not found.']]);
        $this->get('/api/v1/unknown')->assertNotFound()->assertJsonPath('error.code', 'not_found');
        $this->postJson('/api/v1/health')->assertStatus(405)
            ->assertJsonPath('error.code', 'method_not_allowed');
    }

    public function test_api_routes_do_not_start_sessions(): void
    {
        $this->getJson('/api/v1/health')->assertCookieMissing(config('session.cookie', 'laravel_session'));
    }
}
