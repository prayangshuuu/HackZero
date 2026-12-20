<?php

namespace App\Http\Api;

use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Http\Exceptions\ThrottleRequestsException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Symfony\Component\HttpKernel\Exception\MethodNotAllowedHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Throwable;

/** Renders every exception under /api in the shared contract's error format. */
final class ApiErrors
{
    public static function configure(Exceptions $exceptions): void
    {
        $exceptions->render(function (Throwable $error, Request $request): ?JsonResponse {
            return $request->is('api', 'api/*') ? self::render($error) : null;
        });
    }

    public static function response(int $status, string $code, string $message, array $headers = []): JsonResponse
    {
        return new JsonResponse(['error' => ['code' => $code, 'message' => $message]], $status, $headers);
    }

    private static function render(Throwable $error): ?JsonResponse
    {
        return match (true) {
            $error instanceof ApiError => self::response($error->status, $error->errorCode, $error->getMessage()),
            $error instanceof ValidationException => self::response(400, 'invalid_request', $error->validator->errors()->first()),
            $error instanceof AuthenticationException => self::response(401, 'unauthorized', 'Authentication is required.'),
            $error instanceof ThrottleRequestsException => self::response(429, 'rate_limited', 'Too many attempts.', $error->getHeaders()),
            $error instanceof AuthorizationException, $error instanceof AccessDeniedHttpException => self::response(403, 'forbidden', 'This action is not allowed.'),
            $error instanceof NotFoundHttpException => self::response(404, 'not_found', 'Not found.'),
            $error instanceof MethodNotAllowedHttpException => self::response(405, 'method_not_allowed', 'Method not allowed.', $error->getHeaders()),
            $error instanceof HttpExceptionInterface && $error->getStatusCode() < 500 => self::response($error->getStatusCode(), 'invalid_request', 'The request was not accepted.'),
            default => null,
        };
    }
}
