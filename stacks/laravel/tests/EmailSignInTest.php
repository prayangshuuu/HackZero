<?php

namespace Tests;

use App\Models\User;
use App\Notifications\EmailSignInCode;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase;
use Illuminate\Support\Facades\Notification;

final class EmailSignInTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['app.key' => 'base64:'.base64_encode(random_bytes(32))]);
        Notification::fake();
    }

    public function test_email_sign_in_requires_a_verified_email_and_consumes_the_code(): void
    {
        $user = $this->member();
        $this->post('/sign-in/code', ['email' => $user->email])->assertRedirect('/sign-in/code');
        Notification::assertNothingSent();

        $user->markEmailAsVerified();
        $this->post('/sign-in/code', ['email' => $user->email])->assertRedirect('/sign-in/code');
        $this->get('/sign-in/code')->assertOk()->assertSee('Check your email');

        $code = Notification::sent($user, EmailSignInCode::class)->sole()->code;
        $wrong = $code === '000000' ? '111111' : '000000';
        $this->post('/sign-in/code/verify', ['code' => $wrong])->assertSessionHasErrors('code');
        $this->assertGuest();

        $this->post('/sign-in/code/verify', ['code' => $code])->assertRedirect('/dashboard');
        $this->assertAuthenticatedAs($user);
        $this->assertDatabaseCount('email_sign_in_codes', 0);
        $this->assertDatabaseHas('account_sign_ins', ['user_id' => $user->id]);
    }

    private function member(): User
    {
        return User::query()->forceCreate([
            'name' => 'Test member',
            'email' => 'member@example.test',
            'password' => 'The original password',
        ]);
    }
}
