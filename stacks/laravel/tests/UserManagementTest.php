<?php

namespace Tests;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase;
use Illuminate\Support\Facades\Hash;

final class UserManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_real_staff_can_manage_users_and_other_accounts_cannot(): void
    {
        config(['app.key' => 'base64:'.base64_encode(random_bytes(32))]);
        $staff = User::query()->forceCreate(['name' => 'Operator', 'email' => 'staff@example.test', 'is_staff' => true]);
        $member = User::query()->forceCreate(['name' => 'Member', 'email' => 'member@example.test']);
        $demo = User::createDemo();
        $demo->forceFill(['is_staff' => true])->save();

        $this->actingAs($member)->get(route('users.index'))->assertForbidden();
        $this->actingAs($demo)->get(route('users.index'))->assertForbidden();
        $this->actingAs($staff)->get(route('users.index'))->assertOk()->assertSee('Add user')->assertDontSee($demo->email);

        $credentials = [
            'name' => 'New member', 'email' => 'NEW@example.test', 'role' => 'member',
            'password' => 'A fictional password', 'password_confirmation' => 'A fictional password',
        ];
        $this->post(route('users.store'), $credentials)->assertRedirect();
        $account = User::query()->where('email', 'new@example.test')->firstOrFail();
        $this->assertTrue(Hash::check($credentials['password'], $account->password));
        $this->get(route('users.show', $account))->assertOk()->assertSee('New member');
        $this->put(route('users.update', $account), [
            'name' => 'Updated', 'email' => $account->email, 'role' => 'staff',
        ])->assertRedirect(route('users.show', $account));
        $this->assertTrue($account->fresh()->is_staff);
        $this->delete(route('users.destroy', $staff), ['confirm' => 1])->assertForbidden();
        $this->delete(route('users.destroy', $account), ['confirm' => 1])->assertRedirect(route('users.index'));
        $this->assertModelMissing($account);
    }
}
