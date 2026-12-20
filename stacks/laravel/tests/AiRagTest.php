<?php

namespace Tests;

use App\Models\User;
use App\Services\AiRagService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase;
use InvalidArgumentException;

final class AiRagTest extends TestCase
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

    public function test_url_validation_rejects_unsafe_urls(): void
    {
        $service = app(AiRagService::class);
        $this->assertSame('https://api.openai.com/v1', $service->validateUrl('https://api.openai.com/v1/'));
        $this->assertSame('http://localhost:11434/v1', $service->validateUrl('http://localhost:11434/v1'));

        $this->expectException(InvalidArgumentException::class);
        $service->validateUrl('http://169.254.169.254/latest');
    }

    public function test_config_documents_and_rag_query_api(): void
    {
        $user = User::forceCreate([
            'name' => 'RAG User',
            'email' => 'rag@example.invalid',
            'password' => 'secret',
        ]);
        $token = $this->postJson('/api/v1/auth/token', ['intent' => 'demo'])->json('token');

        $this->withToken($token)->putJson('/api/v1/ai/config', [
            'apiUrl' => 'http://localhost:11434/v1',
            'model' => 'llama3.1',
            'topK' => 2,
            'temperature' => 0.3,
            'maxTokens' => 512,
            'systemPrompt' => 'Cite sources.',
        ])->assertOk()->assertJsonPath('config.mode', 'local');

        $doc = $this->withToken($token)->postJson('/api/v1/ai/documents', [
            'title' => 'IELTS Speaking Part 2',
            'source' => 'ielts.md',
            'content' => 'Candidates speak for 1 to 2 minutes on a cue card topic.',
        ])->assertCreated()->json('document');

        $this->withToken($token)->postJson('/api/v1/ai/query', [
            'query' => 'How long do candidates speak in IELTS Speaking Part 2?',
        ])->assertOk()
            ->assertJsonPath('mode', 'local')
            ->assertJsonPath('sources.0.title', 'IELTS Speaking Part 2');

        $this->withToken($token)->deleteJson("/api/v1/ai/documents/{$doc['id']}")
            ->assertOk()
            ->assertJsonPath('deleted', true);

        $this->actingAs($user)->get('/dashboard/ai')->assertOk()->assertSee('AI RAG');
    }
}
