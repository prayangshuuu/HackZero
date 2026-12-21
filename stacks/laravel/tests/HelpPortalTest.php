<?php

namespace Tests;

use App\Models\HelpArticle;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase;

final class HelpPortalTest extends TestCase
{
    use RefreshDatabase;

    public function test_staff_crud_and_public_help_only_expose_published_articles(): void
    {
        config(['app.key' => 'base64:'.base64_encode(random_bytes(32))]);
        $member = User::query()->forceCreate(['name' => 'Member', 'email' => 'member@example.test']);
        $admin = User::query()->forceCreate(['name' => 'Staff', 'email' => 'staff@example.test', 'is_staff' => true]);
        $data = ['title' => 'Signing in', 'category' => 'Account', 'body' => '<b>Use your address.</b>', 'published' => '0'];

        $this->actingAs($member)->post(route('help.manage.store'), $data)->assertForbidden();
        $this->actingAs($admin)->post(route('help.manage.store'), $data)->assertRedirect();
        $article = HelpArticle::query()->sole();
        $this->get(route('help.manage.index'))->assertOk()->assertSee('Draft');
        $this->get(route('help.show', $article))->assertNotFound();
        $this->put(route('help.manage.update', $article), array_replace($data, ['published' => '1']))->assertRedirect();
        $this->get(route('help.index', ['search' => 'Signing']))->assertOk()->assertSee('Signing in');
        $this->get(route('help.show', $article))->assertOk()->assertSee('&lt;b&gt;Use your address.&lt;/b&gt;', false);
        $this->delete(route('help.manage.destroy', $article), ['confirm' => 1])->assertRedirect();
        $this->get(route('help.show', $article))->assertNotFound();
    }
}
