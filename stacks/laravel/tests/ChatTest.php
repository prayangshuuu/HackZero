<?php

namespace Tests;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;

final class ChatTest extends TestCase
{
    use RefreshDatabase;

    private const CHAT = '/dashboard/tools/chat';

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'app.key' => 'base64:'.base64_encode(random_bytes(32)),
            'hackzero.openai.key' => null,
            'hackzero.openai.model' => null,
        ]);
        Http::preventStrayRequests();
    }

    private function account(string $name, bool $staff = false): User
    {
        $user = new User;
        $user->name = $name;
        $user->email = $name.'@example.test';
        $user->is_staff = $staff;
        $user->save();

        return $user;
    }

    private function configure(): void
    {
        config(['hackzero.openai.key' => 'fictional-test-key', 'hackzero.openai.model' => 'fixture-model']);
    }

    public function test_local_guidance_and_provider_role_guard(): void
    {
        $this->get(self::CHAT)->assertRedirect('/sign-in');
        $this->configure();
        $member = $this->account('chat-member');

        $this->actingAs($member)->get(self::CHAT)->assertOk()->assertDontSee('Send to OpenAI');
        $this->post(self::CHAT, ['message' => 'How do I test?', 'mode' => 'local'])
            ->assertOk()->assertSee('Test the main workflow');
        $this->post(self::CHAT, ['message' => 'x', 'mode' => 'provider'])->assertForbidden();
        $this->post(self::CHAT, ['message' => 'x', 'mode' => 'other'])->assertBadRequest();
        $this->post(self::CHAT, ['message' => str_repeat('x', 1001), 'mode' => 'local'])->assertUnprocessable();
        $this->assertNull(session('_old_input'));
        Http::assertNothingSent();
    }

    public function test_staff_without_configuration_cannot_use_the_provider(): void
    {
        $this->actingAs($this->account('chat-staff', staff: true))
            ->post(self::CHAT, ['message' => 'x', 'mode' => 'provider'])->assertForbidden();
        Http::assertNothingSent();
    }

    public function test_provider_request_body_reply_and_pause(): void
    {
        $this->configure();
        Http::fake(['api.openai.com/v1/responses' => Http::response(['output' => [
            ['type' => 'reasoning'],
            ['type' => 'message', 'content' => [['type' => 'output_text', 'text' => 'Mocked <reply>']]],
        ]])]);
        $this->actingAs($this->account('chat-staff', staff: true));
        $data = ['message' => 'Build a demo', 'mode' => 'provider'];

        $this->get(self::CHAT)->assertSee('Send to OpenAI');
        $this->post(self::CHAT, $data)->assertOk()->assertSee('Mocked &lt;reply&gt;', false);
        Http::assertSent(fn (Request $request): bool => $request->url() === 'https://api.openai.com/v1/responses'
            && $request->method() === 'POST'
            && $request->hasHeader('Authorization', 'Bearer fictional-test-key')
            && $request['input'] === 'Build a demo'
            && $request['model'] === 'fixture-model'
            && $request['store'] === false
            && $request['max_output_tokens'] === 350);

        $this->post(self::CHAT, $data)->assertStatus(429)->assertSee('Wait 15 seconds');
        Http::assertSentCount(1);
    }

    public function test_provider_failures_and_oversized_replies_are_rejected(): void
    {
        $this->configure();
        Http::fake(['api.openai.com/*' => Http::sequence()
            ->push(['error' => 'unavailable'], 500)
            ->push(str_repeat('x', 70000))
            ->push(['output' => []])]);

        foreach (['first', 'second', 'third'] as $name) {
            $this->actingAs($this->account($name, staff: true))
                ->post(self::CHAT, ['message' => 'Plan', 'mode' => 'provider'])
                ->assertStatus(502)->assertSee('did not return a reply');
        }
        Http::assertSentCount(3);
    }
}
