<?php

namespace Tests;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase;

final class NavigationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config(['app.key' => 'base64:'.base64_encode(random_bytes(32))]);
    }

    public function test_member_navigation_identifies_the_current_page_and_excludes_operator_links(): void
    {
        $this->actingAs(User::createDemo())->get('/dashboard')
            ->assertOk()
            ->assertSee('aria-current="page"', false)
            ->assertSee('id="app-drawer"', false)
            ->assertSee(route('logout'), false)
            ->assertDontSee(route('operator'), false);
    }

    public function test_account_menu_and_footer_link_to_account_tools(): void
    {
        $this->actingAs(User::createDemo())->get('/dashboard')
            ->assertOk()
            ->assertSee('aria-label="Footer"', false)
            ->assertSee(route('profile.edit'), false)
            ->assertSee(route('profile.security'), false)
            ->assertSee(route('api-tokens.index'), false)
            ->assertSee(route('webhooks.index'), false);
    }

    public function test_operator_navigation_renders_an_operator_link(): void
    {
        $user = User::createDemo();
        $user->is_staff = true;
        $user->save();

        $this->actingAs($user)->get('/dashboard/operator')
            ->assertOk()
            ->assertSee(route('operator'), false);
    }
}
