<?php

namespace App\Http\Controllers;

use App\Models\BillingInvoice;
use App\Services\BillingService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use InvalidArgumentException;

class BillingController
{
    public function __construct(private readonly BillingService $billing) {}

    public function index(Request $request): Response|RedirectResponse
    {
        $userId = (int) $request->user()->id;
        $message = '';
        $status = 200;

        if ($request->isMethod('post')) {
            $planId = trim((string) $request->input('plan_id', ''));
            try {
                $this->billing->subscribe($userId, $planId);

                return redirect()->route('billing.index');
            } catch (InvalidArgumentException $e) {
                $message = $e->getMessage();
                $status = 400;
            }
        }

        return response()->view('billing.index', [
            'plans' => $this->billing->plans(),
            'subscription' => $this->billing->getSubscription($userId),
            'invoices' => BillingInvoice::where('owner_id', $userId)->orderByDesc('issued_at')->limit(50)->get(),
            'message' => $message,
        ], $status);
    }
}
