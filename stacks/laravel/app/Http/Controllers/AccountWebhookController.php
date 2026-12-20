<?php

namespace App\Http\Controllers;

use App\Models\AccountWebhook;
use App\Models\User;
use App\Webhooks\AccountWebhookEvents;
use App\Webhooks\ApprovedWebhookReceiver;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

final class AccountWebhookController
{
    private const MAX_WEBHOOKS = 20;

    public function index(Request $request): Response
    {
        $webhooks = AccountWebhook::query()
            ->where('user_id', $request->user()->id)
            ->latest('id')
            ->limit(self::MAX_WEBHOOKS)
            ->get();

        return response()->view('profile.webhooks', [
            'webhooks' => $webhooks,
            'events' => AccountWebhookEvents::EVENTS,
        ])->header('Cache-Control', 'no-store, private');
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'url' => ['required', 'string', 'max:500'],
            'events' => ['required', 'array', 'min:1', 'max:'.count(AccountWebhookEvents::EVENTS)],
            'events.*' => ['required', 'string', 'distinct', Rule::in(array_keys(AccountWebhookEvents::EVENTS))],
        ]);

        if (! ApprovedWebhookReceiver::validUrl($data['url'])) {
            throw ValidationException::withMessages(['url' => 'Enter an HTTPS address without credentials, a non-default port, a query string or a fragment.']);
        }

        $account = $request->user();
        $secret = Str::random(48);
        DB::transaction(function () use ($account, $data, $secret): void {
            User::query()->whereKey($account->id)->lockForUpdate()->firstOrFail();

            if (AccountWebhook::query()->where('user_id', $account->id)->count() >= self::MAX_WEBHOOKS) {
                throw ValidationException::withMessages(['url' => 'The account already has 20 webhooks.']);
            }

            AccountWebhook::query()->create([
                'user_id' => $account->id,
                'url' => $data['url'],
                'events' => array_values($data['events']),
                'secret' => $secret,
                'is_active' => true,
            ]);
        });

        return $this->backToList('Webhook added.')->with('plainWebhookSecret', $secret);
    }

    public function update(Request $request, string $webhook): RedirectResponse
    {
        $subscription = $this->owned($request, $webhook);
        $data = $request->validate(['is_active' => ['required', 'boolean']]);
        $subscription->update($data);

        return $this->backToList($subscription->is_active ? 'Webhook turned on.' : 'Webhook paused.');
    }

    public function destroy(Request $request, string $webhook): RedirectResponse
    {
        $this->owned($request, $webhook)->delete();

        return $this->backToList('Webhook deleted.');
    }

    public function regenerate(Request $request, string $webhook): RedirectResponse
    {
        $subscription = $this->owned($request, $webhook);
        $secret = Str::random(48);
        $subscription->update(['secret' => $secret]);

        return $this->backToList('Signing secret replaced.')->with('plainWebhookSecret', $secret);
    }

    public function ping(Request $request, string $webhook): RedirectResponse
    {
        $subscription = $this->owned($request, $webhook);
        $body = AccountWebhookEvents::body(AccountWebhookEvents::payload('webhook.ping'));
        $signature = AccountWebhookEvents::signature($body, $subscription->secret);
        $status = 'Test event prepared locally.';

        if ($subscription->is_active && ApprovedWebhookReceiver::enabledFor($subscription->url)) {
            $code = ApprovedWebhookReceiver::send($subscription->url, $body, $signature);
            $status = $code === null
                ? 'Test event prepared. The receiver did not respond.'
                : 'Test request returned HTTP '.$code.'.';
        }

        return $this->backToList($status)->with('webhookTest', ['body' => $body, 'signature' => $signature]);
    }

    public function deliver(Request $request, string $webhook): RedirectResponse
    {
        $subscription = $this->owned($request, $webhook);

        if (! $subscription->is_active || ! $subscription->last_event || ! ApprovedWebhookReceiver::enabledFor($subscription->url)) {
            return $this->backToList('Enable an approved receiver and record an event before sending.');
        }

        $body = AccountWebhookEvents::body($subscription->last_event);
        $signature = AccountWebhookEvents::signature($body, $subscription->secret);
        $code = ApprovedWebhookReceiver::send($subscription->url, $body, $signature);

        return $this->backToList($code === null
            ? 'The receiver did not respond.'
            : 'Event request returned HTTP '.$code.'.');
    }

    private function owned(Request $request, string $id): AccountWebhook
    {
        return AccountWebhook::query()->where('user_id', $request->user()->id)->findOrFail($id);
    }

    private function backToList(string $status): RedirectResponse
    {
        return redirect()->route('webhooks.index')->with('status', $status);
    }
}
