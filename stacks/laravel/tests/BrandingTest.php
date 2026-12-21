<?php

namespace Tests;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase;

final class BrandingTest extends TestCase
{
    use RefreshDatabase;

    public function test_only_staff_can_customize_and_reset_branding(): void
    {
        config(['app.key' => 'base64:'.base64_encode(random_bytes(32))]);
        $member = User::query()->forceCreate(['name' => 'Member', 'email' => 'member@example.test']);
        $staff = User::query()->forceCreate(['name' => 'Staff', 'email' => 'staff@example.test', 'is_staff' => true]);
        $branding = ['name' => 'Example Platform', 'tagline' => 'Build together.', 'accent' => '#5182c2'];
        $this->actingAs($member)->put(route('branding.update'), $branding)->assertForbidden();
        $this->actingAs($staff)->put(route('branding.update'), $branding)->assertRedirect();
        $this->get('/')->assertOk()->assertSee('Example Platform')->assertSee('Build together.')
            ->assertSee('--platform-accent: #5182c2', false);
        $this->get(route('branding.index'))->assertOk()->assertSee('#5182c2');
        $this->put(route('branding.update'), array_replace($branding, ['accent' => '#bad;']))->assertSessionHasErrors('accent');
        $this->delete(route('branding.destroy'), ['confirm' => 1])->assertRedirect();
        $this->get('/')->assertOk()->assertDontSee('Example Platform');
    }
}
