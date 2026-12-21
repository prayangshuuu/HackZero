<?php

namespace Tests;

use App\Models\ReferralCode;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase;

final class ReferralTest extends TestCase
{
    use RefreshDatabase;

    public function test_owner_referral_actions_and_signup_attribution(): void
    {
        config(['app.key' => 'base64:'.base64_encode(random_bytes(32))]);
        $owner = User::query()->forceCreate(['name' => 'Owner', 'email' => 'owner@example.test']);
        $other = User::query()->forceCreate(['name' => 'Other', 'email' => 'other@example.test']);
        $this->actingAs($owner)->post(route('referrals.store'), ['name' => 'Friends'])->assertRedirect();
        $link = ReferralCode::query()->sole();

        $this->actingAs($other)->patch(route('referrals.update', $link), ['name' => 'Stolen', 'active' => 1])->assertNotFound();
        $this->actingAs($owner)->patch(route('referrals.update', $link), ['name' => 'Colleagues', 'active' => 1])->assertRedirect();
        $this->get(route('referrals.index'))->assertOk()->assertSee('Colleagues');
        $this->post(route('logout'));
        $this->get(route('referrals.join', $link->code))->assertRedirect(route('register'));
        $this->post(route('register.store'), [
            'name' => 'Referred member', 'email' => 'referred@example.test', 'terms' => 1,
            'password' => 'A fictional password', 'password_confirmation' => 'A fictional password',
        ])->assertRedirect(route('dashboard'));
        $this->assertDatabaseHas('referral_attributions', ['inviter_id' => $owner->id, 'code' => $link->code]);
        $this->actingAs($owner)->delete(route('referrals.destroy', $link))->assertRedirect();
        $this->assertModelMissing($link);
        $this->assertDatabaseCount('referral_attributions', 1);
    }
}
