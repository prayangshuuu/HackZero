<?php

namespace Tests;

use App\Models\AccountWebhook;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;

final class AccountWebhooksTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['app.key' => 'base64:'.base64_encode(random_bytes(32))]);
        Http::preventStrayRequests();
    }

    public function test_an_account_can_create_pause_resume_rotate_and_delete_its_webhook(): void
    {
        $this->get('/profile/webhooks')->assertRedirect('/sign-in');

        $user = User::createDemo();
        $this->actingAs($user)->get('/profile/webhooks')->assertOk()->assertSee('No webhooks yet');
        $this->post('/profile/webhooks', [
            'url' => 'https://hooks.example.test/account',
            'events' => ['account.profile.updated'],
        ])->assertRedirect('/profile/webhooks')->assertSessionHas('plainWebhookSecret');

        $hook = AccountWebhook::query()->sole();
        $secret = $hook->secret;
        $this->assertSame($user->id, $hook->user_id);
        $this->assertNotSame($secret, DB::table('account_webhooks')->value('secret'));
        $this->get('/profile/webhooks')->assertOk()->assertSee($secret)->assertHeader('Cache-Control', 'no-store, private');
        $this->get('/profile/webhooks')->assertOk()->assertDontSee($secret);

        $this->patch(route('webhooks.update', $hook), ['is_active' => '0'])->assertRedirect('/profile/webhooks');
        $this->assertFalse($hook->refresh()->is_active);
        $this->patch(route('webhooks.update', $hook), ['is_active' => '1'])->assertRedirect('/profile/webhooks');
        $this->assertTrue($hook->refresh()->is_active);

        $this->post(route('webhooks.regenerate', $hook))->assertRedirect('/profile/webhooks')->assertSessionHas('plainWebhookSecret');
        $this->assertNotSame($secret, $hook->refresh()->secret);
        $this->delete(route('webhooks.destroy', $hook))->assertRedirect('/profile/webhooks');
        $this->assertModelMissing($hook);
    }

    public function test_webhook_controls_and_events_are_owner_scoped(): void
    {
        $owner = User::createDemo();
        $observer = User::createDemo();
        $hook = $this->makeWebhook($owner);

        $this->actingAs($observer)->get('/profile/webhooks')->assertOk()->assertDontSee($hook->url);
        $this->patch(route('webhooks.update', $hook), ['is_active' => false])->assertNotFound();
        $this->post(route('webhooks.ping', $hook))->assertNotFound();
        $this->post(route('webhooks.deliver', $hook))->assertNotFound();
        $this->post(route('webhooks.regenerate', $hook))->assertNotFound();
        $this->delete(route('webhooks.destroy', $hook))->assertNotFound();

        event('account.profile.updated', [$observer->id]);
        event('account.password.updated', [$owner->id]);
        $this->assertSame(0, $hook->refresh()->events_count);
        $this->actingAs($owner)->patch('/profile', ['name' => 'Updated member'])->assertRedirect('/profile');
        $this->assertSame(1, $hook->refresh()->events_count);
        $this->assertSame('account.profile.updated', $hook->last_event['event']);
        $this->assertSame(['event', 'id', 'createdAt'], array_keys($hook->last_event));

        $hook->update(['is_active' => false]);
        event('account.profile.updated', [$owner->id]);
        $this->assertSame(1, $hook->refresh()->events_count);
        Http::assertNothingSent();
    }

    public function test_webhook_input_requires_https_and_known_events(): void
    {
        $user = User::createDemo();
        $this->actingAs($user)->from('/profile/webhooks');

        foreach ([
            'http://hooks.example.test/account',
            'https://user@hooks.example.test/account',
            'https://hooks.example.test:8443/account',
            'https://hooks.example.test/account?secret=example',
        ] as $url) {
            $this->post('/profile/webhooks', ['url' => $url, 'events' => ['account.profile.updated']])->assertSessionHasErrors('url');
        }

        $this->post('/profile/webhooks', [
            'url' => 'https://hooks.example.test/account',
            'events' => ['release.submitted'],
        ])->assertSessionHasErrors('events.0');
        $this->assertDatabaseEmpty('account_webhooks');
    }

    public function test_preview_returns_a_signed_payload_without_contacting_unapproved_receivers(): void
    {
        $owner = User::createDemo();
        $hook = $this->makeWebhook($owner);

        $response = $this->actingAs($owner)->post(route('webhooks.ping', $hook));
        $response->assertRedirect('/profile/webhooks')->assertSessionHas('status', 'Test event prepared locally.');

        $test = session('webhookTest');
        $this->assertSame('webhook.ping', json_decode($test['body'], true)['event']);
        $this->assertSame(hash_hmac('sha256', $test['body'], $hook->secret), $test['signature']);
        Http::assertNothingSent();
    }

    public function test_an_approved_test_sends_the_signed_body_only_to_the_configured_receiver(): void
    {
        if (! extension_loaded('curl')) {
            $this->markTestSkipped('Approved webhook delivery requires the optional cURL extension.');
        }

        $owner = User::createDemo();
        $hook = $this->makeWebhook($owner);
        config([
            'account-webhooks.receiver_url' => $hook->url,
            'account-webhooks.receiver_ip' => '8.8.8.8',
        ]);
        Http::fake(function (Request $request, array $options) use ($hook) {
            $this->assertSame($hook->url, $request->url());
            $this->assertFalse($options['allow_redirects']);
            $this->assertSame('', $options['proxy']);
            $this->assertSame(['hooks.example.test:443:8.8.8.8'], $options['curl'][CURLOPT_RESOLVE]);

            return Http::response('', 302, ['Location' => 'https://different.example.test/']);
        });

        $this->actingAs($owner)->post(route('webhooks.ping', $hook))
            ->assertRedirect('/profile/webhooks')
            ->assertSessionHas('status', 'Test request returned HTTP 302.');
        Http::assertSentCount(1);
        Http::assertSent(fn (Request $sent): bool => $sent->url() === $hook->url
            && $sent->method() === 'POST'
            && $sent->hasHeader('X-Signature', hash_hmac('sha256', $sent->body(), $hook->secret)));
    }

    public function test_mismatched_paused_or_private_receivers_remain_local(): void
    {
        $owner = User::createDemo();
        $hook = $this->makeWebhook($owner);
        config([
            'account-webhooks.receiver_url' => $hook->url.'/different',
            'account-webhooks.receiver_ip' => '8.8.8.8',
        ]);

        $this->actingAs($owner)->post(route('webhooks.ping', $hook))->assertSessionHas('status', 'Test event prepared locally.');
        event('account.profile.updated', [$owner->id]);
        $this->post(route('webhooks.deliver', $hook))->assertSessionHas('status', 'Enable an approved receiver and record an event before sending.');

        config(['account-webhooks.receiver_url' => $hook->url, 'account-webhooks.receiver_ip' => '127.0.0.1']);
        $this->post(route('webhooks.ping', $hook))->assertSessionHas('status', 'Test event prepared locally.');

        $hook->update(['is_active' => false]);
        config(['account-webhooks.receiver_ip' => '8.8.8.8']);
        $this->post(route('webhooks.ping', $hook))->assertSessionHas('status', 'Test event prepared locally.');
        Http::assertNothingSent();
    }

    public function test_an_approved_receiver_can_receive_the_last_real_account_event_on_request(): void
    {
        if (! extension_loaded('curl')) {
            $this->markTestSkipped('Approved webhook delivery requires the optional cURL extension.');
        }

        $owner = User::createDemo();
        $hook = $this->makeWebhook($owner);
        config([
            'account-webhooks.receiver_url' => $hook->url,
            'account-webhooks.receiver_ip' => '8.8.8.8',
        ]);
        Http::fake([$hook->url => Http::response('', 204)]);

        $this->actingAs($owner)->post(route('webhooks.deliver', $hook))
            ->assertSessionHas('status', 'Enable an approved receiver and record an event before sending.');
        event('account.profile.updated', [$owner->id]);
        Http::assertNothingSent();
        $lastEvent = $hook->refresh()->last_event;
        $this->get('/profile/webhooks')->assertSee('Send latest event');
        $this->post(route('webhooks.deliver', $hook))->assertSessionHas('status', 'Event request returned HTTP 204.');

        Http::assertSentCount(1);
        Http::assertSent(fn (Request $sent): bool => json_decode($sent->body(), true) === $lastEvent
            && $sent->hasHeader('X-Signature', hash_hmac('sha256', $sent->body(), $hook->secret)));
    }

    private function makeWebhook(User $owner): AccountWebhook
    {
        return AccountWebhook::query()->create([
            'user_id' => $owner->id,
            'url' => 'https://hooks.example.test/account',
            'events' => ['account.profile.updated'],
            'secret' => 'example-test-signing-secret',
        ])->refresh();
    }
}
