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

        $this->get('/dashboard')->assertOk()->assertSee('Account overview');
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
        $this->get('/dashboard')->assertOk()->assertSee('Admin dashboard');
        $this->get('/dashboard/operator')->assertOk()->assertSee('Admin dashboard');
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
        $this->assertDatabaseCount('users', 0);
    }
}
