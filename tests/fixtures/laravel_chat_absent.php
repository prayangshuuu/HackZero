<?php

namespace Tests;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase;
use Illuminate\Support\Facades\Route;

final class ChatAbsentTest extends TestCase
{
    use RefreshDatabase;

    public function test_removed_ai_has_no_route_navigation_or_configuration(): void
    {
        config(['app.key' => 'base64:'.base64_encode(random_bytes(32))]);
        $user = new User;
        $user->name = 'Isolated member';
        $user->email = 'isolated@example.test';
        $user->is_staff = true;
        $user->save();

        $this->actingAs($user)->get('/dashboard')->assertOk()->assertDontSee('AI RAG');
        $this->get('/dashboard/ai')->assertNotFound();
        $this->post('/dashboard/ai', ['action' => 'query', 'query' => 'x'])->assertNotFound();
        $this->assertFalse(Route::has('ai.index'));
        $this->assertNull(config('hackzero.ai'));
    }
}
