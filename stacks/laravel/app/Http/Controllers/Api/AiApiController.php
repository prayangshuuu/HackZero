<?php

namespace App\Http\Controllers\Api;

use App\Models\AiDocument;
use App\Services\AiRagService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use InvalidArgumentException;

class AiApiController
{
    public function __construct(private readonly AiRagService $rag) {}

    public function config(Request $request): JsonResponse
    {
        return response()->json([
            'config' => $this->rag->getConfig((int) $request->user()->id),
        ]);
    }

    public function updateConfig(Request $request): JsonResponse
    {
        try {
            $config = $this->rag->updateConfig((int) $request->user()->id, $request->all());
        } catch (InvalidArgumentException $e) {
            return $this->apiError(400, 'invalid_request', $e->getMessage());
        }

        return response()->json(['config' => $config]);
    }

    public function documents(Request $request): JsonResponse
    {
        $docs = AiDocument::where('owner_id', $request->user()->id)
            ->orderByDesc('created_at')
            ->limit(100)
            ->get()
            ->map(fn (AiDocument $doc): array => $this->serializeDocument($doc));

        return response()->json(['documents' => $docs]);
    }

    public function storeDocument(Request $request): JsonResponse
    {
        $title = is_string($request->input('title')) ? trim($request->input('title')) : '';
        $content = is_string($request->input('content')) ? trim($request->input('content')) : '';
        $source = is_string($request->input('source')) ? trim($request->input('source')) : '';

        if ($title === '' || strlen($title) > 160 || $content === '' || strlen($content) > 12000) {
            return $this->apiError(
                400,
                'invalid_request',
                'title (1-160 chars) and content (1-12000 chars) are required.'
            );
        }

        $doc = AiDocument::create([
            'owner_id' => $request->user()->id,
            'title' => substr($title, 0, 160),
            'source' => $source !== '' ? substr($source, 0, 160) : 'manual',
            'content' => substr($content, 0, 12000),
        ]);

        return response()->json(['document' => $this->serializeDocument($doc)], 201);
    }

    public function deleteDocument(Request $request, string $id): JsonResponse
    {
        $deleted = AiDocument::where('id', $id)
            ->where('owner_id', $request->user()->id)
            ->delete();
        if ($deleted === 0) {
            return $this->apiError(404, 'not_found', 'Document not found.');
        }

        return response()->json(['deleted' => true, 'id' => $id]);
    }

    public function query(Request $request): JsonResponse
    {
        $query = is_string($request->input('query')) ? trim($request->input('query')) : '';
        if ($query === '' || strlen($query) > 1000) {
            return $this->apiError(400, 'invalid_request', 'query must be 1 to 1000 characters.');
        }

        $topK = is_numeric($request->input('topK')) ? (int) $request->input('topK') : null;
        $systemPrompt = is_string($request->input('systemPrompt')) ? $request->input('systemPrompt') : null;

        return response()->json(
            $this->rag->queryRag((int) $request->user()->id, $query, $topK, $systemPrompt)
        );
    }

    /** @return array<string, mixed> */
    private function serializeDocument(AiDocument $doc): array
    {
        return [
            'id' => (string) $doc->id,
            'title' => $doc->title,
            'source' => $doc->source,
            'content' => $doc->content,
            'excerpt' => substr($doc->content, 0, 180),
            'createdAt' => $doc->created_at?->toISOString() ?? '',
        ];
    }

    private function apiError(int $status, string $code, string $message): JsonResponse
    {
        return response()->json(['error' => ['code' => $code, 'message' => $message]], $status);
    }
}
