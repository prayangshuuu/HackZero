@extends('layouts.app')
@section('title', 'Passkeys | HackZero')
@section('content')
<div class="foundation-stack">
    @include('foundation.header', [
        'eyebrow' => 'Security settings', 'heading' => 'Passkeys',
        'description' => 'Sign in with a passkey from your device or password manager.',
        'icon' => 'M15.5 3a5.5 5.5 0 0 0-4.9 8l-7.6 7.5V22h4v-3h3v-3l2.7-2.7a5.5 5.5 0 1 0 2.8-10.3zM17 7h.01',
        'action' => ['url' => route('profile.security'), 'label' => 'Security settings'],
    ])
    <form class="panel foundation-form" method="post" action="{{ route('passkeys.store') }}" data-passkey-form data-options="{{ route('passkeys.options') }}" hidden>
        @csrf
        <label>Device name <input name="name" placeholder="e.g. My laptop" maxlength="80" required></label>
        <div><button type="submit">Add a passkey</button></div>
        <p data-passkey-status role="status"></p>
    </form>
    <section class="panel">
        <h2>Your passkeys</h2>
        @forelse ($passkeys as $passkey)
            <form class="foundation-form" method="post" action="{{ route('passkeys.update', $passkey->id) }}">
                @csrf
                @method('PATCH')
                <label>Device name <input name="name" value="{{ $passkey->name }}" maxlength="80" required></label>
                <p>{{ $passkey->last_used_at ? 'Last used '.$passkey->last_used_at->diffForHumans() : 'Never used' }}</p>
                <div><button>Rename</button></div>
            </form>
            <form method="post" action="{{ route('passkeys.destroy', $passkey->id) }}">
                @csrf
                @method('DELETE')
                <button class="outline">Remove passkey</button>
            </form>
        @empty
            <p>No passkeys registered.</p>
        @endforelse
    </section>
</div>
<script src="{{ asset('passkeys.js') }}" defer></script>
@endsection
