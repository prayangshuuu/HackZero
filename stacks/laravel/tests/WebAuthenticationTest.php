<?php

namespace Tests;

use App\Models\User;
use App\Notifications\EmailSignInCode;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;

final class WebAuthenticationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['app.key' => 'base64:'.base64_encode(random_bytes(32))]);
        Notification::fake();
    }

    public function test_auth_pages_render_the_reference_artwork_and_link_to_password_recovery(): void
    {
        $this->get('/sign-in')->assertOk()->assertSee('auth/mark-jet.svg')
            ->assertSee('auth/logo-spotify-label.png')->assertSee('Forgot it?')->assertSee('Email me a code');
        $this->get('/register')->assertOk()->assertSee('Your first release')
            ->assertSee('data-auth-strength', false)->assertSee('data-auth-match', false);
        $this->get('/forgot-password')->assertOk()->assertSee('Send Reset Link');

        $this->post('/register', [
            'name' => 'Member',
            'email' => 'member@example.test',
            'password' => 'A very long password',
            'password_confirmation' => 'A very long password',
        ])->assertSessionHasErrors('terms');

        $this->assertDatabaseCount('users', 0);
    }

    public function test_password_reset_uses_a_single_use_email_link(): void
    {
        $user = $this->member();
        $this->post('/forgot-password', ['email' => $user->email])->assertSessionHas('status');
        $notification = Notification::sent($user, ResetPassword::class)->sole();
        $this->get(route('password.reset', ['token' => $notification->token, 'email' => $user->email]))
            ->assertOk()->assertSee('Set new password');

        $request = [
            'email' => $user->email,
            'token' => $notification->token,
            'password' => 'A replacement password',
            'password_confirmation' => 'A replacement password',
        ];

        $this->post('/reset-password', $request)->assertRedirect('/sign-in');
        $this->assertTrue(Hash::check($request['password'], $user->fresh()->password));
        $this->post('/reset-password', $request)->assertSessionHasErrors('email');
        $this->assertGuest();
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

    public function test_confirmation_and_verification_use_the_current_account(): void
    {
        $user = $this->member();
        $this->actingAs($user)->get('/verify-email')->assertRedirect('/confirm-password');
        $this->get('/confirm-password')->assertOk()->assertSee('Confirm password');
        $this->post('/confirm-password', ['password' => 'The original password'])->assertRedirect('/verify-email');
        $this->get('/verify-email')->assertOk()->assertSee('Resend Verification Email');

        $this->post('/email/verification-notification')->assertSessionHas('status');
        $notification = Notification::sent($user, VerifyEmail::class)->sole();
        $this->get($notification->toMail($user)->actionUrl)->assertRedirect('/profile');
        $this->assertTrue($user->fresh()->hasVerifiedEmail());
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
