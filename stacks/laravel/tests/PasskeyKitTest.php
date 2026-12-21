<?php

namespace Tests;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase;
use Laravel\Passkeys\Passkey;

final class PasskeyKitTest extends TestCase
{
    use RefreshDatabase;

    public function test_passkey_options_require_confirmation_and_devices_are_owner_scoped(): void
    {
        $testKey = 'base64:'.base64_encode(random_bytes(32));
        config([
            'app.key' => $testKey,
            'passkeys.user_handle_secret' => $testKey,
            'passkeys.relying_party_id' => 'example.test',
            'passkeys.allowed_origins' => ['https://example.test'],
        ]);
        $one = User::query()->forceCreate(['name' => 'One', 'email' => 'one@example.test']);
        $two = User::query()->forceCreate(['name' => 'Two', 'email' => 'two@example.test']);

        $this->getJson(route('login.passkey.options'))->assertOk()->assertJsonStructure(['options' => ['challenge']]);
        $this->actingAs($one)->get(route('passkeys.index'))->assertRedirect(route('password.confirm'));
        $this->withSession(['auth.password_confirmed_at' => time()])
            ->getJson(route('passkeys.options'))->assertOk()->assertJsonStructure(['options' => ['challenge', 'user']]);

        $passkey = Passkey::query()->forceCreate([
            'user_id' => $two->id, 'name' => 'Device', 'credential_id' => 'fictional-credential', 'credential' => [],
        ]);
        $this->patch(route('passkeys.update', $passkey->id), ['name' => 'Other'])->assertNotFound();
        $this->delete(route('passkeys.destroy', $passkey))->assertForbidden();

        $this->actingAs($two)->patch(route('passkeys.update', $passkey->id), ['name' => 'Personal device'])->assertRedirect();
        $this->assertSame('Personal device', $passkey->fresh()->name);
        $this->delete(route('passkeys.destroy', $passkey))->assertRedirect();
        $this->assertModelMissing($passkey);
    }
}
