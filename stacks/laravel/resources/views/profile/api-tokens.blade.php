@extends('layouts.app')

@section('title', 'API tokens | HackZero')

@push('styles')
    <link rel="stylesheet" href="{{ asset('api-tokens.css') }}">
    <script src="{{ asset('api-tokens.js') }}" defer></script>
@endpush

@section('content')
@include('profile.partials.styles')
<div class="profile-stack api-token-stack">
    <svg class="api-token-symbols" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
        <symbol id="profile-token-key" viewBox="0 0 24 24">
            <circle cx="8" cy="15" r="5"/><path d="m12 12 8-8 2 2-3 3 1 1-2 2-1-1-3 3"/>
        </symbol>
        <symbol id="profile-token-code" viewBox="0 0 24 24">
            <path d="m9 6-6 6 6 6m6-12 6 6-6 6"/>
        </symbol>
        <symbol id="profile-token-book" viewBox="0 0 24 24">
            <path d="M12 7c-3-2-6-2-9-1v13c3-1 6-1 9 1 3-2 6-2 9-1V6c-3-1-6-1-9 1v13"/>
        </symbol>
    </svg>

    <section class="page-heading api-token-heading" aria-labelledby="page-title">
        <span class="api-token-heading-tile" aria-hidden="true"><svg class="api-token-icon"><use href="#profile-token-code"/></svg></span>
        <div class="page-heading-copy">
            <p class="api-token-heading-label">Developers</p>
            <h1 id="page-title">API tokens</h1>
            <p>Let your own site or tools work with your account.</p>
            <a class="button outline api-token-docs" href="https://github.com/prayangshuuu/HackZero/blob/main/contracts/openapi.json">
                <svg class="api-token-icon" aria-hidden="true"><use href="#profile-token-book"/></svg>
                API docs
            </a>
        </div>
    </section>
    @include('profile.partials.tabs')

    @if ($plainTextToken !== null)
        <section class="api-token-secret" aria-labelledby="new-token-title">
            <svg class="api-token-icon" aria-hidden="true"><use href="#profile-token-key"/></svg>
            <div>
                <h2 id="new-token-title">Your new token. Copy it now</h2>
                <code id="new-token-value">{{ $plainTextToken }}</code>
                <p>Keep it private. Anyone who has it can use your account. It is only shown here.</p>
                <button type="button" class="button api-token-copy" data-copy-token hidden>Copy</button>
                <span role="status" data-copy-status></span>
            </div>
        </section>
    @endif

    <section class="profile-card">
        <div class="profile-card-header"><h2>Your tokens</h2></div>
        @if ($tokens->isEmpty())
            <div class="api-token-empty">
                <span class="api-token-empty-icon"><svg class="api-token-icon" aria-hidden="true"><use href="#profile-token-key"/></svg></span>
                <p class="api-token-empty-title">No tokens yet</p>
                <p>Make one when you want to connect something.</p>
            </div>
        @else
            <ul class="api-token-list">
                @foreach ($tokens as $token)
                    @php
                        $permission = $token->can('read') ? ($token->can('write') ? 'Read and change' : 'Read only') : 'Change only';
                        $expired = $token->expires_at->lessThanOrEqualTo(now());
                    @endphp
                    <li class="api-token-row">
                        <span class="api-token-row-icon"><svg class="api-token-icon" aria-hidden="true"><use href="#profile-token-key"/></svg></span>
                        <div class="api-token-row-info">
                            <strong>{{ $token->name ?? 'Sign-in token' }}</strong>
                            <p>{{ $permission }} · {{ $token->last_used_at ? 'Used '.$token->last_used_at->diffForHumans() : 'Never used' }}</p>
                            <p>{{ $expired ? 'Stopped working' : 'Works until' }} {{ $token->expires_at->format('j M Y') }}</p>
                        </div>
                        @if ($expired)
                            <span class="api-token-badge">Expired</span>
                        @endif
                        <form method="post" action="{{ route('api-tokens.update', $token->id) }}">
                            @csrf
                            @method('PATCH')
                            <label>Token name <input name="name" value="{{ $token->name ?? 'Sign-in token' }}" maxlength="255" required></label>
                            <button class="outline">Rename</button>
                        </form>
                        <form method="post" action="{{ route('api-tokens.destroy', $token->id) }}" data-confirm-token>
                            @csrf
                            @method('DELETE')
                            <button class="button outline api-token-delete" type="submit">Delete</button>
                        </form>
                    </li>
                @endforeach
            </ul>
        @endif
        @if ($tokens->hasPages())
            <nav class="profile-card-footer api-token-pagination" aria-label="Token list pages">
                @if ($tokens->previousPageUrl())
                    <a class="button outline" href="{{ $tokens->previousPageUrl() }}">Previous</a>
                @endif
                @if ($tokens->nextPageUrl())
                    <a class="button outline" href="{{ $tokens->nextPageUrl() }}">Next</a>
                @endif
            </nav>
        @endif
    </section>

    <form class="profile-card" method="post" action="{{ route('api-tokens.store') }}">
        @csrf
        <div class="profile-card-header"><h2>New token</h2></div>
        <div class="profile-card-body api-token-form">
            <div class="api-token-field">
                <label for="token-name">Name <span aria-hidden="true">*</span></label>
                <input type="text" id="token-name" name="name" value="{{ old('name') }}" maxlength="255" placeholder="My website" required
                    aria-describedby="token-name-help{{ $errors->has('name') ? ' token-name-error' : '' }}" @error('name') aria-invalid="true" @enderror>
                <p id="token-name-help">So you remember what it's for.</p>
                @error('name') <p class="api-token-error" id="token-name-error">{{ $message }}</p> @enderror
            </div>
            <div class="api-token-field">
                <label for="token-expiration">Works for <span aria-hidden="true">*</span></label>
                <select id="token-expiration" name="expires_at" required @error('expires_at') aria-invalid="true" aria-describedby="token-expiration-error" @enderror>
                    @foreach ([30, 60, 90] as $days)
                        <option value="{{ $days }}" @selected((string) old('expires_at', '30') === (string) $days)>{{ $days }} days</option>
                    @endforeach
                </select>
                @error('expires_at') <p class="api-token-error" id="token-expiration-error">{{ $message }}</p> @enderror
            </div>

            <fieldset class="api-token-abilities" @if ($errors->has('abilities') || $errors->has('abilities.*')) aria-describedby="token-abilities-error" @endif>
                <legend>What can it do?</legend>
                <div class="api-token-options">
                    @foreach (['read' => ['Read', 'View data your account can access.'], 'write' => ['Change', 'Add, edit and delete data your account can change.']] as $key => [$label, $help])
                        <label class="api-token-option">
                            <input type="checkbox" name="abilities[]" value="{{ $key }}" @checked(in_array($key, (array) old('abilities', ['read']), true))>
                            <span><strong>{{ $label }}</strong><span>{{ $help }}</span></span>
                        </label>
                    @endforeach
                </div>
                @if ($errors->has('abilities') || $errors->has('abilities.*'))
                    <p class="api-token-error" id="token-abilities-error">{{ $errors->first('abilities') ?: $errors->first('abilities.*') }}</p>
                @endif
            </fieldset>
        </div>
        <div class="profile-card-footer"><button class="button" type="submit">Make token</button></div>
    </form>
</div>
@endsection
