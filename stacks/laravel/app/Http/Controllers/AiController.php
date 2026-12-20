<?php

namespace App\Http\Controllers;

use App\Models\AiDocument;
use App\Services\AiRagService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use InvalidArgumentException;

class AiController
{
    public function __construct(private readonly AiRagService $rag) {}

    public function index(Request $request): Response|RedirectResponse
    {
        $userId = (int) $request->user()->id;
        $result = null;
        $message = '';
        $status = 200;

        if ($request->isMethod('post')) {
            $action = (string) $request->input('action', '');
            if ($action === 'config') {
                try {
                    $this->rag->updateConfig($userId, [
                        'apiUrl' => $request->input('api_url', ''),
                        'apiKey' => $request->input('api_key', ''),
                        'model' => $request->input('model', ''),
                        'systemPrompt' => $request->input('system_prompt', ''),
                        'topK' => $request->input('top_k', 3),
                        'temperature' => $request->input('temperature', 0.2),
                        'maxTokens' => $request->input('max_tokens', 400),
                    ]);
                    $message = 'Saved AI configuration.';
                } catch (InvalidArgumentException $e) {
                    $message = $e->getMessage();
                    $status = 400;
                }
            } elseif ($action === 'index') {
                $title = trim((string) $request->input('title', ''));
                $content = trim((string) $request->input('content', ''));
                $source = trim((string) $request->input('source', '')) ?: 'manual';
                if ($title !== '' && $content !== '') {
                    AiDocument::create([
                        'owner_id' => $userId,
                        'title' => substr($title, 0, 160),
                        'source' => substr($source, 0, 160),
                        'content' => substr($content, 0, 12000),
                    ]);

                    return redirect()->route('ai.index');
                }
                $message = 'Title and content are required.';
                $status = 400;
            } elseif ($action === 'delete') {
                $docId = trim((string) $request->input('doc_id', ''));
                if ($docId !== '') {
                    AiDocument::where('id', $docId)->where('owner_id', $userId)->delete();
                }

                return redirect()->route('ai.index');
            } elseif ($action === 'query') {
                $query = trim((string) $request->input('query', ''));
                if ($query !== '') {
                    $result = $this->rag->queryRag($userId, $query);
                } else {
                    $message = 'Query is required.';
                    $status = 400;
                }
            }
        }

        return response()->view('ai.index', [
            'config' => $this->rag->getConfig($userId),
            'documents' => AiDocument::where('owner_id', $userId)->orderByDesc('created_at')->limit(100)->get(),
            'result' => $result,
            'message' => $message,
        ], $status);
    }
}
