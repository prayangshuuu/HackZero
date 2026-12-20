<?php

namespace Tests;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;

final class AccountTest extends TestCase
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

    public function test_demo_creates_a_member_without_a_password_and_staff_access(): void
    {
        $this->get('/dashboard')->assertRedirect('/sign-in');
        $this->get('/sign-in')->assertOk()->assertSee('Demo Member')->assertSee('Demo Admin');
        $this->post('/demo')->assertRedirect('/dashboard');

        $user = User::query()->sole();
        $this->assertTrue($user->is_demo);
        $this->assertFalse($user->is_staff);
        $this->assertNull($user->password);
        $this->assertAuthenticatedAs($user);

        $this->get('/dashboard')->assertOk()->assertSee('Member workspace');
        $this->get('/dashboard/operator')->assertForbidden();
        $this->get('/sign-out')->assertMethodNotAllowed();
        $this->post('/sign-out')->assertRedirect('/');
        $this->assertGuest();
    }

    public function test_database_authentication_and_operator_access(): void
    {
        $password = bin2hex(random_bytes(20));
        $user = new User;
        $user->name = 'Fictional operator';
        $user->email = 'operator@example.test';
        $user->password = $password;
        $user->is_staff = true;
        $user->save();

        $this->assertTrue(Hash::check($password, $user->password));
        $this->post('/sign-in', ['email' => $user->email, 'password' => 'incorrect'])
            ->assertSessionHasErrors('email');
        $this->assertGuest();
        $this->post('/sign-in', ['email' => 'OPERATOR@example.test', 'password' => $password])
            ->assertRedirect('/dashboard');
        $this->assertAuthenticatedAs($user);
        $this->get('/dashboard')->assertOk()->assertSee('System control panel');
        $this->get('/dashboard/operator')->assertOk()->assertSee('System control panel');
    }

    public function test_operator_command_creates_staff_and_keeps_existing_accounts(): void
    {
        $password = bin2hex(random_bytes(16));
        $arguments = ['email' => 'staff@example.test'];
        $this->artisan('hackzero:operator', $arguments)
            ->expectsQuestion('Operator password (12 to 72 bytes)', $password)
            ->assertSuccessful();

        $user = User::query()->sole();
        $this->assertTrue($user->is_staff);
        $this->assertTrue(Hash::check($password, $user->password));

        $this->artisan('hackzero:operator', $arguments)->assertFailed();
        $this->assertDatabaseCount('users', 1);
    }

    public function test_registration_creates_a_member_and_signs_them_in(): void
    {
        $password = bin2hex(random_bytes(16));

        $this->get('/sign-in')->assertOk()->assertSee('Create a free account');
        $this->get('/register')->assertOk()->assertSee('Create your account');
        $this->post('/register', [
            'name' => 'New member', 'terms' => '1',
            'email' => 'MEMBER@example.test',
            'password' => $password,
            'password_confirmation' => $password,
            'is_staff' => true,
            'is_demo' => true,
        ])->assertRedirect('/dashboard');

        $user = User::query()->sole();
        $this->assertSame('member@example.test', $user->email);
        $this->assertFalse($user->is_demo);
        $this->assertFalse($user->is_staff);
        $this->assertTrue(Hash::check($password, $user->password));
        $this->assertAuthenticatedAs($user);
        $this->get('/dashboard/operator')->assertForbidden();
        $this->get('/register')->assertRedirect('/dashboard');
    }

    public function test_registration_validates_confirmation_length_and_email_uniqueness(): void
    {
        $password = bin2hex(random_bytes(16));
        $member = new User;
        $member->name = 'Existing member';
        $member->email = 'member@example.test';
        $member->password = $password;
        $member->save();

        $details = ['name' => 'New member', 'terms' => '1', 'email' => 'MEMBER@example.test'];
        $this->from('/register')->post('/register', $details + [
            'password' => $password,
            'password_confirmation' => 'does not match',
        ])->assertRedirect('/register')->assertSessionHasErrors(['email', 'password'])
            ->assertSessionMissing('_old_input.password')
            ->assertSessionMissing('_old_input.password_confirmation');

        $longPassword = str_repeat('é', 37);
        $this->from('/register')->post('/register', [
            'name' => 'New member', 'terms' => '1',
            'email' => 'another@example.test',
            'password' => $longPassword,
            'password_confirmation' => $longPassword,
        ])->assertRedirect('/register')->assertSessionHasErrors('password');
        $this->assertGuest();
        $this->assertDatabaseCount('users', 1);
    }

    public function test_successful_login_can_remember_a_member(): void
    {
        $password = bin2hex(random_bytes(16));
        $member = new User;
        $member->name = 'Existing member';
        $member->email = 'member@example.test';
        $member->password = $password;
        $member->save();

        $this->post('/sign-in', ['email' => $member->email, 'password' => $password, 'remember' => '1'])
            ->assertRedirect('/dashboard')
            ->assertCookie(Auth::guard('web')->getRecallerName());
        $this->assertAuthenticatedAs($member);
    }

    public function test_demo_can_be_disabled(): void
    {
        config(['hackzero.demo' => false]);
        $this->get('/sign-in')->assertOk()->assertDontSee('Demo Member');
        $this->post('/demo')->assertNotFound();
        $this->assertDatabaseCount('users', 0);
    }

    public function test_demo_requires_real_csrf_middleware_outside_the_test_bypass(): void
    {
        $this->app->instance('env', 'local');

        $this->post('/demo')->assertStatus(419);
        $this->post('/register')->assertStatus(419);
        $this->assertDatabaseCount('users', 0);
    }
}
