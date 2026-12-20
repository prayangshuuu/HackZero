<?php

namespace App\Toolkit;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use JsonException;

final class OpenAiReplies
{
    private const ENDPOINT = 'https://api.openai.com/v1/responses';

    private const MAX_BYTES = 65536;

    public static function configured(): bool
    {
        return filled(config('hackzero.openai.key')) && filled(config('hackzero.openai.model'));
    }

    public static function local(string $message): string
    {
        $text = mb_strtolower($message);
        if (str_contains($text, 'test')) {
            return 'Test the main workflow, a rejected input, and access from another workspace.';
        }
        if (str_contains($text, 'demo') || str_contains($text, 'pitch')) {
            return 'Show the problem, one working workflow, and what the audience can try next.';
        }

        return 'Pick one short user workflow. Write the acceptance checks, then build and verify it end to end.';
    }

    public static function ask(string $message): ?string
    {
        try {
            $response = Http::withToken(config('hackzero.openai.key'))
                ->acceptJson()
                ->connectTimeout(5)
                ->timeout(10)
                ->withOptions(['allow_redirects' => false, 'stream' => true])
                ->post(self::ENDPOINT, [
                    'model' => config('hackzero.openai.model'),
                    'input' => $message,
                    'instructions' => 'Give concise, practical software project planning advice.',
                    'store' => false,
                    'max_output_tokens' => 350,
                ]);
            if ($response->status() !== 200) {
                return null;
            }

            $body = $response->toPsrResponse()->getBody();
            $payload = '';
            while (! $body->eof() && strlen($payload) <= self::MAX_BYTES) {
                $payload .= $body->read(8192);
            }
            if (strlen($payload) > self::MAX_BYTES) {
                return null;
            }

            $parts = [];
            foreach (json_decode($payload, true, 32, JSON_THROW_ON_ERROR)['output'] ?? [] as $item) {
                if (($item['type'] ?? null) !== 'message' || ! is_array($item['content'] ?? null)) {
                    continue;
                }
                foreach ($item['content'] as $content) {
                    if (($content['type'] ?? null) === 'output_text' && is_string($content['text'] ?? null)) {
                        $parts[] = $content['text'];
                    }
                }
            }
        } catch (ConnectionException|JsonException|\TypeError) {
            return null;
        }

        $reply = mb_substr(trim(implode("\n", $parts)), 0, 4000);

        return $reply === '' ? null : $reply;
    }
}
