@extends('layouts.app')

@section('title', 'Webhooks | HackZero')

@push('styles')
    <link rel="stylesheet" href="{{ asset('webhooks.css') }}">
@endpush

@section('content')
@include('profile.partials.styles')
<div class="profile-stack webhook-profile">
    @include('profile.partials.heading', [
        'heading' => 'Webhooks', 'description' => 'Subscribe to account events and test a signed request.',
        'icon' => 'developers', 'label' => 'Developers',
        'docsUrl' => 'https://github.com/prayangshuuu/HackZero/blob/main/contracts/openapi.json',
    ])
    @include('profile.partials.tabs')

    @if (session('plainWebhookSecret'))
        <section class="profile-card webhook-feedback" aria-labelledby="webhook-secret-title">
            <div class="profile-card-body">
                <h2 id="webhook-secret-title">Your signing secret. Copy it now</h2>
                <p>Use this secret to check the <code>X-Signature</code> header with HMAC-SHA256 over the raw request body. This page shows the secret once.</p>
                <pre><code>{{ session('plainWebhookSecret') }}</code></pre>
            </div>
        </section>
    @endif

    @if (session('webhookTest'))
        <section class="profile-card webhook-feedback" aria-labelledby="webhook-test-title">
            <div class="profile-card-body">
                <h2 id="webhook-test-title">Test event</h2>
                <pre><code>{{ session('webhookTest.body') }}</code></pre>
                <p><strong>X-Signature</strong> <code>{{ session('webhookTest.signature') }}</code></p>
            </div>
        </section>
    @endif

    <section class="profile-card" aria-labelledby="webhooks-list-title">
        <div class="profile-card-header">
            <h2 id="webhooks-list-title">Your webhooks</h2>
        </div>
        @forelse ($webhooks as $webhook)
            @php
                $canSendTest = $webhook->is_active && \App\Webhooks\ApprovedWebhookReceiver::enabledFor($webhook->url);
            @endphp
            <article class="webhook-row">
                <div class="webhook-row-summary">
                    <div>
                        <p class="webhook-address">{{ $webhook->url }}</p>
                        <p class="webhook-meta">{{ implode(', ', $webhook->events) }}</p>
                        <p class="webhook-meta">{{ $webhook->events_count ? $webhook->events_count.' recorded locally' : 'No events recorded yet' }}</p>
                    </div>
                    <span class="webhook-badge">{{ $webhook->is_active ? 'On' : 'Paused' }}</span>
                </div>
                <div class="webhook-actions">
                    <form method="post" action="{{ route('webhooks.ping', $webhook) }}">
                        @csrf
                        <button class="button outline" type="submit">{{ $canSendTest ? 'Send a test' : 'Preview a test' }}</button>
                    </form>
                    <form method="post" action="{{ route('webhooks.update', $webhook) }}">
                        @csrf
                        @method('PATCH')
                        <input type="hidden" name="is_active" value="{{ $webhook->is_active ? 0 : 1 }}">
                        <button class="button outline" type="submit">{{ $webhook->is_active ? 'Pause' : 'Turn on' }}</button>
                    </form>
                    <details class="webhook-confirm">
                        <summary class="button outline">New secret</summary>
                        <form method="post" action="{{ route('webhooks.regenerate', $webhook) }}">
                            @csrf
                            <p>The old secret stops working immediately.</p>
                            <button type="submit">Replace secret</button>
                        </form>
                    </details>
                    <details class="webhook-confirm">
                        <summary class="button outline">Delete</summary>
                        <form method="post" action="{{ route('webhooks.destroy', $webhook) }}">
                            @csrf
                            @method('DELETE')
                            <p>Remove this webhook and its latest recorded event.</p>
                            <button type="submit">Delete webhook</button>
                        </form>
                    </details>
                </div>
                @if ($webhook->last_event)
                    <details class="webhook-event">
                        <summary>Latest recorded event</summary>
                        <pre><code>{{ \App\Webhooks\AccountWebhookEvents::body($webhook->last_event) }}</code></pre>
                        @if ($canSendTest)
                            <form method="post" action="{{ route('webhooks.deliver', $webhook) }}">
                                @csrf
                                <button type="submit" class="button outline">Send latest event</button>
                            </form>
                        @endif
                    </details>
                @endif
            </article>
        @empty
            <div class="webhook-empty">
                <span class="webhook-empty-icon" aria-hidden="true">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a4 4 0 0 0 6 .5l3-3a4 4 0 1 0-5.7-5.7l-1.7 1.7"/><path d="M14 11a4 4 0 0 0-6-.5l-3 3a4 4 0 1 0 5.7 5.7l1.7-1.7"/></svg>
                </span>
                <h3>No webhooks yet</h3>
                <p>Add an address and choose which account events to record.</p>
            </div>
        @endforelse
    </section>

    <form class="profile-card" method="post" action="{{ route('webhooks.store') }}" aria-labelledby="webhook-new-title">
        @csrf
        <div class="profile-card-header">
            <h2 id="webhook-new-title">New webhook</h2>
        </div>
        <div class="profile-card-body webhook-form-fields">
            <div>
                <label for="webhook-url">Address <span aria-hidden="true">*</span></label>
                <input id="webhook-url" name="url" type="url" maxlength="500" required placeholder="https://example.com/webhooks/account"
                       aria-describedby="webhook-url-hint @error('url') webhook-url-error @enderror"
                       @error('url') aria-invalid="true" @enderror
                       value="{{ is_string(old('url')) ? old('url') : '' }}">
                <p id="webhook-url-hint" class="webhook-meta">Events are recorded locally. Send tests and your latest event to the receiver approved by your operator.</p>
                @error('url')
                    <p id="webhook-url-error" class="error">{{ $message }}</p>
                @enderror
            </div>
            <fieldset class="webhook-events">
                <legend>Tell me when</legend>
                <div class="webhook-options">
                    @foreach ($events as $event => $label)
                        <label>
                            <input type="checkbox" name="events[]" value="{{ $event }}" @checked(in_array($event, (array) old('events', []), true))>
                            <span>{{ $label }} <code>{{ $event }}</code></span>
                        </label>
                    @endforeach
                </div>
                @if ($errors->has('events') || $errors->has('events.*'))
                    <p class="error">{{ $errors->first('events') ?: $errors->first('events.*') }}</p>
                @endif
            </fieldset>
        </div>
        <div class="profile-card-footer">
            <button type="submit">Add webhook</button>
        </div>
    </form>
</div>
@endsection
