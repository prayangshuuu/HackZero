<?php

namespace App\Services;

use App\Models\AiConfig;
use App\Models\AiDocument;
use Illuminate\Support\Facades\Http;
use InvalidArgumentException;

class AiRagService
{
    public const DEFAULT_SYSTEM_PROMPT = 'Answer the query using only the pulled context. Cite source titles when available.';

    public function validateUrl(string $raw): string
    {
        $trimmed = rtrim(trim($raw), '/');
        if ($trimmed === '') {
            return '';
        }
        $parts = parse_url($trimmed);
        if (! is_array($parts) || ! isset($parts['scheme'], $parts['host'])) {
            throw new InvalidArgumentException('Invalid AI API URL.');
        }
        $scheme = strtolower($parts['scheme']);
        $host = strtolower($parts['host']);
        $isHttps = $scheme === 'https';
        $isLocalHttp = $scheme === 'http' && in_array($host, ['localhost', '127.0.0.1'], true);
        if (! $isHttps && ! $isLocalHttp) {
            throw new InvalidArgumentException('AI API URL must use https:// or http://localhost / http://127.0.0.1.');
        }

        return $trimmed;
    }

    /** @return array<string, mixed> */
    public function getConfig(int $ownerId): array
    {
        $cfg = $this->resolvedConfig($ownerId);
        $hasKey = $cfg['api_key'] !== '';

        return [
            'apiUrl' => $cfg['api_url'],
            'model' => $cfg['model'],
            'hasApiKey' => $hasKey,
            'apiKeyPreview' => $this->maskKey($cfg['api_key']),
            'systemPrompt' => $cfg['system_prompt'],
            'temperature' => $cfg['temperature'],
            'maxTokens' => $cfg['max_tokens'],
            'topK' => $cfg['top_k'],
            'mode' => ($cfg['api_url'] !== '' && $hasKey) ? 'provider' : 'local',
        ];
    }

    /** @param array<string, mixed> $patch
     * @return array<string, mixed>
     */
    public function updateConfig(int $ownerId, array $patch): array
    {
        $current = $this->resolvedConfig($ownerId);
        $apiUrl = array_key_exists('apiUrl', $patch)
            ? $this->validateUrl((string) ($patch['apiUrl'] ?? ''))
            : $current['api_url'];

        $apiKey = $current['api_key'];
        if (($patch['clearApiKey'] ?? false) === true) {
            $apiKey = '';
        } elseif (is_string($patch['apiKey'] ?? null) && trim($patch['apiKey']) !== '') {
            $apiKey = substr(trim($patch['apiKey']), 0, 256);
        }

        $model = (is_string($patch['model'] ?? null) && trim($patch['model']) !== '')
            ? substr(trim($patch['model']), 0, 120)
            : $current['model'];

        $systemPrompt = (is_string($patch['systemPrompt'] ?? null) && trim($patch['systemPrompt']) !== '')
            ? substr(trim($patch['systemPrompt']), 0, 1000)
            : $current['system_prompt'];

        $temperature = $this->clampFloat($patch['temperature'] ?? null, 0.0, 2.0, $current['temperature']);
        $maxTokens = $this->clampInt($patch['maxTokens'] ?? null, 64, 4096, $current['max_tokens']);
        $topK = $this->clampInt($patch['topK'] ?? null, 1, 10, $current['top_k']);

        AiConfig::updateOrCreate(
            ['owner_id' => $ownerId],
            [
                'api_url' => $apiUrl,
                'api_key' => $apiKey,
                'model' => $model,
                'system_prompt' => $systemPrompt,
                'temperature' => $temperature,
                'max_tokens' => $maxTokens,
                'top_k' => $topK,
            ]
        );

        return $this->getConfig($ownerId);
    }

    /** @return array<int, array<string, mixed>> */
    public function pullRelevantDocuments(int $ownerId, string $query, int $topK): array
    {
        $rawTerms = preg_split('/[^a-z0-9]+/', strtolower($query)) ?: [];
        $terms = array_values(array_unique(array_filter($rawTerms, fn (string $t): bool => strlen($t) >= 2)));
        if ($terms === []) {
            return [];
        }

        $scored = [];
        $docs = AiDocument::where('owner_id', $ownerId)->orderByDesc('created_at')->limit(100)->get();
        foreach ($docs as $doc) {
            $titleLower = strtolower($doc->title);
            $bodyLower = strtolower($doc->content);
            $score = 0;
            foreach ($terms as $term) {
                if (str_contains($titleLower, $term)) {
                    $score += 2;
                }
                if (str_contains($bodyLower, $term)) {
                    $score += 1;
                }
            }
            if ($score > 0) {
                $scored[] = [
                    'id' => (string) $doc->id,
                    'title' => $doc->title,
                    'source' => $doc->source,
                    'score' => $score,
                    'excerpt' => substr($doc->content, 0, 220),
                ];
            }
        }
        usort($scored, fn (array $a, array $b): int => $b['score'] <=> $a['score']);

        return array_slice($scored, 0, $topK);
    }

    /** @return array<string, mixed> */
    public function queryRag(int $ownerId, string $query, ?int $topK = null, ?string $systemPrompt = null): array
    {
        $cfg = $this->resolvedConfig($ownerId);
        $resolvedTopK = $this->clampInt($topK, 1, 10, $cfg['top_k']);
        $resolvedPrompt = (is_string($systemPrompt) && trim($systemPrompt) !== '')
            ? substr(trim($systemPrompt), 0, 1000)
            : $cfg['system_prompt'];

        $sources = $this->pullRelevantDocuments($ownerId, $query, $resolvedTopK);

        if ($cfg['api_url'] !== '' && $cfg['api_key'] !== '') {
            $context = $sources !== []
                ? implode("\n\n", array_map(
                    fn (array $s, int $i): string => '['.($i + 1)."] {$s['title']} ({$s['source']}):\n{$s['excerpt']}",
                    $sources,
                    array_keys($sources)
                ))
                : 'No indexed documents matched the query.';

            $response = Http::withToken($cfg['api_key'])
                ->timeout(10)
                ->withOptions(['allow_redirects' => false])
                ->post($cfg['api_url'].'/chat/completions', [
                    'model' => $cfg['model'],
                    'temperature' => $cfg['temperature'],
                    'max_tokens' => $cfg['max_tokens'],
                    'messages' => [
                        ['role' => 'system', 'content' => $resolvedPrompt],
                        ['role' => 'user', 'content' => "Context:\n{$context}\n\nQuery: {$query}"],
                    ],
                ]);

            if ($response->successful()) {
                $text = $response->json('choices.0.message.content');
                if (is_string($text) && trim($text) !== '') {
                    return [
                        'answer' => substr(trim($text), 0, 4000),
                        'mode' => 'provider',
                        'model' => $cfg['model'],
                        'sources' => $sources,
                    ];
                }
            }
        }

        if ($sources !== []) {
            $summary = implode(' | ', array_map(fn (array $s): string => "[{$s['title']}] {$s['excerpt']}", $sources));
            $answer = 'Pulled '.count($sources)." source(s) for \"{$query}\": {$summary}";
        } else {
            $answer = "No indexed documents matched \"{$query}\". Index documents first or configure an AI provider URL and key.";
        }

        return [
            'answer' => $answer,
            'mode' => 'local',
            'model' => $cfg['model'] !== '' ? $cfg['model'] : 'local-rag',
            'sources' => $sources,
        ];
    }

    /** @return array<string, mixed> */
    private function resolvedConfig(int $ownerId): array
    {
        $envUrl = rtrim(trim((string) config('hackzero.ai.url', '')), '/');
        $envKey = trim((string) config('hackzero.ai.key', ''));
        $envModel = trim((string) config('hackzero.ai.model', 'local-rag')) ?: 'local-rag';

        $row = AiConfig::where('owner_id', $ownerId)->first();
        if (! $row) {
            return [
                'api_url' => $envUrl,
                'api_key' => $envKey,
                'model' => $envModel,
                'system_prompt' => self::DEFAULT_SYSTEM_PROMPT,
                'temperature' => 0.2,
                'max_tokens' => 400,
                'top_k' => 3,
            ];
        }

        return [
            'api_url' => $row->api_url !== '' ? $row->api_url : $envUrl,
            'api_key' => $row->api_key !== '' ? $row->api_key : $envKey,
            'model' => $row->model !== '' ? $row->model : $envModel,
            'system_prompt' => $row->system_prompt !== '' ? $row->system_prompt : self::DEFAULT_SYSTEM_PROMPT,
            'temperature' => (float) $row->temperature,
            'max_tokens' => (int) $row->max_tokens,
            'top_k' => (int) $row->top_k,
        ];
    }

    private function maskKey(string $key): string
    {
        if ($key === '') {
            return '';
        }

        return strlen($key) <= 6 ? '****' : '****'.substr($key, -4);
    }

    private function clampFloat(mixed $value, float $low, float $high, float $fallback): float
    {
        if (! is_numeric($value)) {
            return $fallback;
        }

        return max($low, min($high, (float) $value));
    }

    private function clampInt(mixed $value, int $low, int $high, int $fallback): int
    {
        if (! is_numeric($value)) {
            return $fallback;
        }

        return max($low, min($high, (int) $value));
    }
}
