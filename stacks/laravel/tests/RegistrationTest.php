<?php

namespace Tests;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase;
use Illuminate\Support\Facades\Hash;

final class RegistrationTest extends TestCase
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

    public function test_registration_artwork_and_terms_validation(): void
    {
        $this->get('/register')->assertOk()->assertSee('Your HackZero account')
            ->assertSee('data-auth-strength', false)->assertSee('data-auth-match', false);

        $this->post('/register', [
            'name' => 'Member',
            'email' => 'member@example.test',
            'password' => 'A very long password',
            'password_confirmation' => 'A very long password',
        ])->assertSessionHasErrors('terms');

        $this->assertDatabaseCount('users', 0);
    }

    public function test_registration_requires_csrf(): void
    {
        $this->app->instance('env', 'local');
        $this->post('/register')->assertStatus(419);
    }
}
