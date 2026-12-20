<?php

namespace Tests;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase;
use Illuminate\Support\Facades\Route;

final class ChatAbsentTest extends TestCase
{
    use RefreshDatabase;

    public function test_removed_chat_has_no_route_navigation_or_configuration(): void
    {
        config(['app.key' => 'base64:'.base64_encode(random_bytes(32))]);
        $user = new User;
        $user->name = 'Isolated member';
        $user->email = 'isolated@example.test';
        $user->is_staff = true;
        $user->save();

        $this->actingAs($user)->get('/dashboard/tools')->assertOk()->assertDontSee('Workspace chat');
        $this->get('/dashboard/tools/chat')->assertNotFound();
        $this->post('/dashboard/tools/chat', ['mode' => 'local', 'message' => 'x'])->assertNotFound();
        $this->assertFalse(Route::has('toolkit.chat'));
        $this->assertNull(config('hackzero.openai'));
    }
}
