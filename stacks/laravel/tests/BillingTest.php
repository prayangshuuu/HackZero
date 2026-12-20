<?php

namespace Tests;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase;

final class BillingTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'app.key' => 'base64:'.base64_encode(random_bytes(32)),
            'hackzero.demo' => true,
        ]);
    }

    public function test_billing_api_and_owner_scoped_invoices(): void
    {
        $user = User::forceCreate([
            'name' => 'Billing User',
            'email' => 'billing@example.invalid',
            'password' => 'secret',
        ]);
        $token = $this->postJson('/api/v1/auth/token', ['intent' => 'demo'])->json('token');
        $otherToken = $this->postJson('/api/v1/auth/token', ['intent' => 'demo'])->json('token');

        $this->withToken($token)->getJson('/api/v1/billing/plans')
            ->assertOk()
            ->assertJsonCount(3, 'plans');

        $invId = $this->withToken($token)->postJson('/api/v1/billing/subscription', ['planId' => 'pro'])
            ->assertCreated()
            ->assertJsonPath('subscription.planId', 'pro')
            ->json('invoice.id');

        $this->withToken($token)->getJson("/api/v1/billing/invoices/{$invId}")
            ->assertOk()
            ->assertJsonPath('invoice.planId', 'pro');

        $this->withToken($otherToken)->getJson("/api/v1/billing/invoices/{$invId}")
            ->assertNotFound();

        $this->actingAs($user)->get('/dashboard/billing')->assertOk()->assertSee('Billing');
    }
}
