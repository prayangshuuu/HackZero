<?php

namespace App\Http\Controllers\Api;

use App\Models\BillingInvoice;
use App\Services\BillingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use InvalidArgumentException;

class BillingApiController
{
    public function __construct(private readonly BillingService $billing) {}

    public function plans(): JsonResponse
    {
        return response()->json(['plans' => $this->billing->plans()]);
    }

    public function subscription(Request $request): JsonResponse
    {
        return response()->json([
            'subscription' => $this->billing->getSubscription((int) $request->user()->id),
        ]);
    }

    public function subscribe(Request $request): JsonResponse
    {
        $planId = is_string($request->input('planId')) ? trim($request->input('planId')) : '';
        try {
            $result = $this->billing->subscribe((int) $request->user()->id, $planId);
        } catch (InvalidArgumentException $e) {
            return response()->json(['error' => ['code' => 'invalid_request', 'message' => $e->getMessage()]], 400);
        }

        return response()->json($result, 201);
    }

    public function invoices(Request $request): JsonResponse
    {
        $invoices = BillingInvoice::where('owner_id', $request->user()->id)
            ->orderByDesc('issued_at')
            ->limit(50)
            ->get()
            ->map(fn (BillingInvoice $inv): array => $this->billing->serializeInvoice($inv));

        return response()->json(['invoices' => $invoices]);
    }

    public function showInvoice(Request $request, string $id): JsonResponse
    {
        $inv = BillingInvoice::where('id', $id)->where('owner_id', $request->user()->id)->first();
        if (! $inv) {
            return response()->json(['error' => ['code' => 'not_found', 'message' => 'Invoice not found.']], 404);
        }

        return response()->json(['invoice' => $this->billing->serializeInvoice($inv)]);
    }
}
