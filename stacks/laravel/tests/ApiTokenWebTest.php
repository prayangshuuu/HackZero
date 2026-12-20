<?php

namespace Tests;

use App\Http\Middleware\AuthenticateApiToken;
use App\Models\ApiToken;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase;
use Illuminate\Support\Facades\Route;

final class ApiTokenWebTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['app.key' => 'base64:'.base64_encode(random_bytes(32))]);
    }

    public function test_token_is_disclosed_in_the_creation_response_and_respects_its_permissions(): void
    {
        $this->freezeTime();
        $owner = User::createDemo();
        $other = User::createDemo();
        ApiToken::issue($other, ['name' => 'Other account token', 'days' => 60, 'abilities' => ['read']]);
        $this->actingAs($owner);

        $this->get(route('api-tokens.index'))
            ->assertOk()
            ->assertSee('No tokens yet')
            ->assertDontSee('Other account token');

        $created = $this->post(route('api-tokens.store'), [
            'name' => 'My website',
            'expires_at' => '60',
            'abilities' => ['read'],
        ])->assertCreated()
            ->assertHeader('Cache-Control', 'no-store, private')
            ->assertSessionMissing('plainTextToken')
            ->assertSee('Your new token. Copy it now');

        $raw = $created->viewData('plainTextToken');
        $token = ApiToken::query()->whereBelongsTo($owner)->sole();
        $this->assertSame(ApiToken::digest($raw), $token->token_hash);
        $this->assertSame(['read'], $token->abilities);
        $this->assertSame(now()->addDays(60)->timestamp, $token->expires_at->timestamp);

        $this->get(route('api-tokens.index'))
            ->assertOk()
            ->assertSee('My website')
            ->assertSee('Read only')
            ->assertDontSee($raw)
            ->assertDontSee($token->token_hash);

        $this->getJson('/api/v1/me', ['Authorization' => 'Bearer '.$raw])->assertOk();
        $this->assertSame(now()->timestamp, $token->fresh()->last_used_at->timestamp);

        Route::post('/api/web-token-test', fn () => response()->noContent())->middleware(AuthenticateApiToken::class);
        $this->postJson('/api/web-token-test', [], ['Authorization' => 'Bearer '.$raw])->assertForbidden();

        [$writeToken] = ApiToken::issue($owner, ['name' => 'Update service', 'days' => 60, 'abilities' => ['write']]);
        $this->getJson('/api/v1/me', ['Authorization' => 'Bearer '.$writeToken])->assertForbidden();
        $this->postJson('/api/web-token-test', [], ['Authorization' => 'Bearer '.$writeToken])->assertNoContent();
        $this->deleteJson('/api/v1/auth/token', [], ['Authorization' => 'Bearer '.$raw])->assertNoContent();
    }

    public function test_token_management_requires_a_session_and_revocation_checks_ownership(): void
    {
        $owner = User::createDemo();
        $other = User::createDemo();
        [$raw, $token] = ApiToken::issue($owner);
        $page = route('api-tokens.index');
        $remove = route('api-tokens.destroy', $token->id);

        $this->get($page)->assertRedirect('/sign-in');
        $this->post($page)->assertRedirect('/sign-in');
        $this->delete($remove)->assertRedirect('/sign-in');

        $this->actingAs($other)->delete($remove)->assertNotFound();
        $this->assertModelExists($token);
        $this->actingAs($owner)->delete($remove)->assertRedirect($page);
        $this->assertModelMissing($token);
        $this->getJson('/api/v1/me', ['Authorization' => 'Bearer '.$raw])->assertUnauthorized();
    }

    public function test_token_creation_requires_valid_permissions_and_csrf(): void
    {
        $this->actingAs(User::createDemo());
        $this->from(route('api-tokens.index'))->post(route('api-tokens.store'), [
            'name' => '',
            'expires_at' => '365',
            'abilities' => ['*'],
        ])->assertSessionHasErrors(['name', 'expires_at', 'abilities.0']);
        $this->assertDatabaseCount('api_tokens', 0);

        $this->app->instance('env', 'local');
        $this->post(route('api-tokens.store'), [
            'name' => 'My website',
            'expires_at' => '30',
            'abilities' => ['read'],
        ])->assertStatus(419);
        $this->assertDatabaseCount('api_tokens', 0);
    }
}
