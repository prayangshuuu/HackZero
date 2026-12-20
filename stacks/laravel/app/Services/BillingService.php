<?php

namespace App\Services;

use App\Models\BillingInvoice;
use App\Models\BillingSubscription;
use Illuminate\Support\Str;
use InvalidArgumentException;

class BillingService
{
    /** @return array<int, array<string, mixed>> */
    public function plans(): array
    {
        return [
            [
                'id' => 'free',
                'name' => 'Free',
                'priceCents' => 0,
                'currency' => 'USD',
                'interval' => 'month',
                'features' => ['Core workspace', 'Local demo mode', 'Community support'],
            ],
            [
                'id' => 'starter',
                'name' => 'Starter',
                'priceCents' => 1900,
                'currency' => 'USD',
                'interval' => 'month',
                'features' => ['10 workspaces', 'Priority support', 'Custom exports'],
            ],
            [
                'id' => 'pro',
                'name' => 'Pro',
                'priceCents' => 4900,
                'currency' => 'USD',
                'interval' => 'month',
                'features' => ['Unlimited workspaces', 'Audit logs', 'SLA support'],
            ],
        ];
    }

    /** @return array<string, mixed>|null */
    public function findPlan(string $planId): ?array
    {
        foreach ($this->plans() as $plan) {
            if ($plan['id'] === $planId) {
                return $plan;
            }
        }

        return null;
    }

    public function mode(): string
    {
        return trim((string) config('hackzero.billing.stripe_secret', '')) !== '' ? 'stripe' : 'demo';
    }

    /** @return array<string, mixed> */
    public function getSubscription(int $ownerId): array
    {
        $sub = BillingSubscription::where('owner_id', $ownerId)->first();
        if (! $sub) {
            return [
                'planId' => 'free',
                'planName' => 'Free',
                'status' => 'active',
                'currentPeriodEnd' => now()->addDays(30)->toISOString(),
                'mode' => $this->mode(),
            ];
        }
        $plan = $this->findPlan($sub->plan_id) ?? $this->plans()[0];

        return [
            'planId' => $plan['id'],
            'planName' => $plan['name'],
            'status' => $sub->status,
            'currentPeriodEnd' => $sub->current_period_end->toISOString(),
            'mode' => $this->mode(),
        ];
    }

    /** @return array<string, mixed> */
    public function subscribe(int $ownerId, string $planId): array
    {
        $plan = $this->findPlan($planId);
        if (! $plan) {
            throw new InvalidArgumentException('Unknown billing plan.');
        }
        $now = now();
        $periodEnd = $now->copy()->addDays(30);
        $dueAt = $now->copy()->addDays(14);

        BillingSubscription::updateOrCreate(
            ['owner_id' => $ownerId],
            [
                'plan_id' => $plan['id'],
                'status' => 'active',
                'current_period_end' => $periodEnd,
            ]
        );

        $invoice = BillingInvoice::create([
            'owner_id' => $ownerId,
            'invoice_number' => 'INV-'.$now->year.'-'.strtoupper(Str::random(6)),
            'plan_id' => $plan['id'],
            'plan_name' => $plan['name'],
            'amount_cents' => $plan['priceCents'],
            'currency' => $plan['currency'],
            'status' => 'paid',
            'issued_at' => $now,
            'due_at' => $dueAt,
        ]);

        return [
            'subscription' => [
                'planId' => $plan['id'],
                'planName' => $plan['name'],
                'status' => 'active',
                'currentPeriodEnd' => $periodEnd->toISOString(),
                'mode' => $this->mode(),
            ],
            'invoice' => $this->serializeInvoice($invoice),
        ];
    }

    /** @return array<string, mixed> */
    public function serializeInvoice(BillingInvoice $inv): array
    {
        return [
            'id' => (string) $inv->id,
            'invoiceNumber' => $inv->invoice_number,
            'planId' => $inv->plan_id,
            'planName' => $inv->plan_name,
            'amountCents' => (int) $inv->amount_cents,
            'currency' => $inv->currency,
            'status' => $inv->status,
            'issuedAt' => $inv->issued_at->toISOString(),
            'dueAt' => $inv->due_at->toISOString(),
        ];
    }
}
