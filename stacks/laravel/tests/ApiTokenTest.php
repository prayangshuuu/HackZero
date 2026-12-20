<?php

namespace Tests;

use App\Models\ApiToken;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase;

final class ApiTokenTest extends TestCase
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

    /** @return array<string, string> */
    private function bearer(string $token): array
    {
        return ['Authorization' => 'Bearer '.$token];
    }

    public function test_demo_token_identifies_a_new_user_and_can_be_revoked(): void
    {
        $body = $this->postJson('/api/v1/auth/token', ['intent' => 'demo'])
            ->assertCreated()
            ->assertJsonPath('tokenType', 'Bearer')
            ->assertJsonPath('user.role', 'user')
            ->assertJsonPath('user.name', 'Demo member')
            ->json();
        $this->assertMatchesRegularExpression('/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/', $body['expiresAt']);
        $this->assertSame(ApiToken::digest($body['token']), ApiToken::query()->sole()->token_hash);
        $this->assertTrue(User::query()->sole()->is_demo);

        $this->getJson('/api/v1/me', $this->bearer($body['token']))
            ->assertOk()->assertExactJson(['user' => $body['user']]);
        $this->deleteJson('/api/v1/auth/token', [], $this->bearer($body['token']))->assertNoContent();
        $this->assertSame(0, ApiToken::query()->count());
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/v1/me', $this->bearer($body['token']))
            ->assertUnauthorized()
            ->assertJsonPath('error.code', 'unauthorized')
            ->assertHeader('WWW-Authenticate', 'Bearer realm="api"');
    }

    public function test_password_sign_in_reports_roles_and_rejects_bad_credentials(): void
    {
        $staff = new User;
        $staff->name = 'Staff';
        $staff->email = 'staff@example.test';
        $staff->password = 'correct horse battery';
        $staff->is_staff = true;
        $staff->save();

        $this->postJson('/api/v1/auth/token', [
            'intent' => 'password', 'login' => 'STAFF@example.test', 'password' => 'correct horse battery',
        ])->assertCreated()->assertJsonPath('user.role', 'admin');
        $this->postJson('/api/v1/auth/token', [
            'intent' => 'password', 'login' => 'staff@example.test', 'password' => 'wrong',
        ])->assertUnauthorized()->assertJsonPath('error.code', 'invalid_credentials');
    }

    public function test_demo_accounts_cannot_sign_in_with_a_password(): void
    {
        $demo = User::createDemo();
        $this->postJson('/api/v1/auth/token', [
            'intent' => 'password', 'login' => $demo->email, 'password' => 'anything',
        ])->assertUnauthorized();
    }

    public function test_invalid_requests_are_rejected(): void
    {
        foreach ([[], ['intent' => 'operator', 'token' => 'x'], ['intent' => 'password']] as $body) {
            $this->postJson('/api/v1/auth/token', $body)
                ->assertStatus(400)->assertJsonPath('error.code', 'invalid_request');
        }
    }

    public function test_demo_tokens_follow_the_demo_setting(): void
    {
        config(['hackzero.demo' => false]);
        $this->postJson('/api/v1/auth/token', ['intent' => 'demo'])
            ->assertForbidden()->assertJsonPath('error.code', 'demo_disabled');
    }

    public function test_missing_invalid_and_expired_tokens_are_unauthorized(): void
    {
        $this->getJson('/api/v1/me')->assertUnauthorized();
        $this->getJson('/api/v1/me', $this->bearer('nope'))->assertUnauthorized();
        $this->deleteJson('/api/v1/auth/token')->assertUnauthorized();
        $raw = $this->postJson('/api/v1/auth/token', ['intent' => 'demo'])->json('token');
        ApiToken::query()->update(['expires_at' => now()->subSecond()]);
        $this->getJson('/api/v1/me', $this->bearer($raw))->assertUnauthorized();
    }

    public function test_token_requests_are_rate_limited(): void
    {
        for ($attempt = 0; $attempt < 10; $attempt++) {
            $this->postJson('/api/v1/auth/token', ['intent' => 'demo'])->assertCreated();
        }
        $this->postJson('/api/v1/auth/token', ['intent' => 'demo'])
            ->assertStatus(429)->assertJsonPath('error.code', 'rate_limited');
    }

    public function test_api_ignores_browser_sessions(): void
    {
        $this->post('/demo');
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/v1/me')->assertUnauthorized();
    }
}
