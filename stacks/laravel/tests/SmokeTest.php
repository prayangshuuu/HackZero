<?php

namespace Tests;

use Illuminate\Foundation\Testing\TestCase;

final class SmokeTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        config(['app.key' => 'base64:'.base64_encode(random_bytes(32))]);
    }

    public function test_landing_identifies_the_edition(): void
    {
        $this->get('/')->assertOk()->assertSee('HackZero')->assertSee('Laravel / PHP edition');
    }

    public function test_health_exposes_only_status(): void
    {
        $this->getJson('/health')->assertOk()->assertExactJson(['status' => 'ok']);
    }

    public function test_unknown_routes_and_unsupported_health_methods_are_rejected(): void
    {
        $this->get('/unknown')->assertNotFound();
        $this->get('/storage/example')->assertNotFound();
        $this->postJson('/health')->assertMethodNotAllowed();
    }
}
