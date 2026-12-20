<?php

namespace App\Http\Api;

use RuntimeException;

/** An API error with an explicit contract code, such as invalid_credentials. */
final class ApiError extends RuntimeException
{
    public function __construct(public readonly int $status, public readonly string $errorCode, string $message)
    {
        parent::__construct($message);
    }
}
