<?php

namespace App\Toolkit;

use JsonException;

final readonly class TextReport
{
    public function __construct(public int $lines, public int $words, public ?string $json) {}

    public static function from(string $text): self
    {
        $lines = $text === '' ? 0 : count(preg_split('/\r\n|\r|\n/', preg_replace('/(\r\n|\r|\n)$/', '', $text)));
        $words = count(preg_split('/\s+/u', $text, -1, PREG_SPLIT_NO_EMPTY) ?: []);

        return new self($lines, $words, self::formatJson($text));
    }

    private static function formatJson(string $text): ?string
    {
        try {
            // Objects stay objects so "{}" is not rewritten as "[]"; nesting is bounded.
            $value = json_decode($text, false, 64, JSON_THROW_ON_ERROR);
            $formatted = json_encode($value, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
        } catch (JsonException) {
            return null;
        }

        return strlen($formatted) <= 48000 ? $formatted : null;
    }
}
