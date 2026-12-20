<?php

namespace App\Webhooks;

use GuzzleHttp\Exception\TransferException;
use GuzzleHttp\Handler\CurlHandler;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;

final class ApprovedWebhookReceiver
{
    public static function validUrl(string $url): bool
    {
        if (! filter_var($url, FILTER_VALIDATE_URL)) {
            return false;
        }

        $parts = parse_url($url);
        $host = $parts['host'] ?? '';

        return ($parts['scheme'] ?? null) === 'https'
            && filter_var($host, FILTER_VALIDATE_DOMAIN, FILTER_FLAG_HOSTNAME)
            && preg_match('/\.[a-z][a-z0-9-]*$/iD', $host)
            && ($parts['port'] ?? 443) === 443
            && ! isset($parts['user'])
            && ! isset($parts['pass'])
            && ! isset($parts['query'])
            && ! isset($parts['fragment']);
    }

    public static function enabledFor(string $url): bool
    {
        return extension_loaded('curl')
            && $url === config('account-webhooks.receiver_url')
            && self::validUrl($url)
            && filter_var(config('account-webhooks.receiver_ip'), FILTER_VALIDATE_IP, FILTER_FLAG_IPV4 | FILTER_FLAG_GLOBAL_RANGE) !== false;
    }

    public static function send(string $url, string $body, string $signature): ?int
    {
        if (! self::enabledFor($url)) {
            return null;
        }

        $host = strtolower(parse_url($url, PHP_URL_HOST));
        $address = config('account-webhooks.receiver_ip');

        try {
            return Http::withHeaders(['X-Signature' => $signature])
                ->setHandler(new CurlHandler)
                ->withoutRedirecting()
                ->connectTimeout(2)
                ->timeout(4)
                ->withOptions([
                    'proxy' => '',
                    'decode_content' => false,
                    'curl' => [
                        CURLOPT_RESOLVE => ["{$host}:443:{$address}"],
                        CURLOPT_NOPROGRESS => false,
                        CURLOPT_XFERINFOFUNCTION => static fn ($handle, $total, $downloaded): int => max($total, $downloaded) > 65_536 ? 1 : 0,
                    ],
                ])
                ->withBody($body, 'application/json')
                ->post($url)
                ->status();
        } catch (ConnectionException|TransferException) {
            return null;
        }
    }
}
