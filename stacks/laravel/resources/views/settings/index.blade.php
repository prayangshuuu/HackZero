@extends('layouts.app')

@section('title', 'System Settings | HackZero')

@push('styles')
    <link rel="stylesheet" href="{{ asset('foundation.css') }}">
    <link rel="stylesheet" href="{{ asset('settings.css') }}">
@endpush

@section('content')
@php
    $canEdit = auth()->user()->is_staff && ! auth()->user()->is_demo;
    [$heading, $description, $fields, $switches] = match ($tab) {
        'branding' => [
            'Branding', 'Manage your platform’s tagline and primary color.',
            [
                ['tagline', 'Tagline', 'text', 160, false],
                ['primary_color', 'Primary color', 'color', null, true],
            ], [],
        ],
        'security' => [
            'Security & Integrations', 'Manage the saved access and integration preferences.',
            [], [
                ['allow_demo_access', 'Allow demo access', 'Save whether demo access is allowed.'],
                ['webhooks_enabled', 'Enable webhooks', 'Save whether webhook integrations are enabled.'],
            ],
        ],
        default => [
            'General Settings', 'Configure general application settings.',
            [
                ['app_name', 'App name', 'text', 80, true],
                ['support_email', 'Support email', 'email', 254, false],
            ], [
                ['maintenance_mode', 'Maintenance mode', 'Save the platform’s maintenance status.'],
            ],
        ],
    };
@endphp
<div class="settings-page">
    <section class="settings-hero" aria-labelledby="settings-title">
        <div class="settings-hero-tile" aria-hidden="true">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4"/>
            </svg>
        </div>
        <div class="settings-hero-copy">
            <p class="settings-eyebrow">Platform</p>
            <h1 id="settings-title">System Settings</h1>
            <p>Configure platform-wide preferences, branding, and integrations.</p>
        </div>
    </section>

    @if ($errors->any())
        <div class="settings-feedback" role="alert">
            <strong>Review these settings and save again.</strong>
            <ul>
                @foreach ($errors->all() as $message)
                    <li>{{ $message }}</li>
                @endforeach
            </ul>
        </div>
    @endif

    <nav class="settings-tabs" aria-label="Settings">
        @foreach ($tabs as $key => $label)
            <a href="{{ route('settings.index', ['tab' => $key]) }}" @if ($tab === $key) aria-current="page" @endif>{{ $label }}</a>
        @endforeach
    </nav>

    <section class="settings-card" aria-labelledby="settings-section-title">
        <h2 id="settings-section-title">{{ $heading }}</h2>
        <p class="settings-description">{{ $description }}</p>

        @if ($canEdit)
            <form class="settings-form" method="post" action="{{ route('settings.update') }}">
                @csrf
                <input type="hidden" name="tab" value="{{ $tab }}">

                @foreach ($switches as [$name, $label, $hint])
                    <label class="settings-switch-row">
                        <span>
                            <strong>{{ $label }}</strong>
                            <small id="{{ $name }}-hint">{{ $hint }}</small>
                        </span>
                        <input type="hidden" name="{{ $name }}" value="0">
                        <input class="settings-switch" type="checkbox" role="switch" name="{{ $name }}" value="1"
                               aria-label="{{ $label }}" aria-describedby="{{ $name }}-hint"
                               @checked(old($name, $settingsObj->{$name}))>
                    </label>
                @endforeach

                @foreach ($fields as [$name, $label, $type, $max, $required])
                    @php $value = old($name, $settingsObj->{$name}); @endphp
                    <div class="settings-field">
                        <label for="settings-{{ $name }}">{{ $label }}</label>
                        <input id="settings-{{ $name }}" name="{{ $name }}" type="{{ $type }}"
                               value="{{ is_scalar($value) ? $value : '' }}"
                               @if ($max) maxlength="{{ $max }}" @endif
                               @required($required)
                               @error($name) aria-invalid="true" aria-describedby="{{ $name }}-error" @enderror>
                        @error($name)
                            <small id="{{ $name }}-error">{{ $message }}</small>
                        @enderror
                    </div>
                @endforeach
                <div class="settings-form-actions">
                    <button class="settings-save" type="submit">Save</button>
                </div>
            </form>
        @else
            <dl class="settings-values">
                @foreach ($fields as [$name, $label])
                    <div>
                        <dt>{{ $label }}</dt>
                        <dd>{{ $settingsObj->{$name} === '' ? '—' : $settingsObj->{$name} }}</dd>
                    </div>
                @endforeach
                @foreach ($switches as [$name, $label])
                    <div>
                        <dt>{{ $label }}</dt>
                        <dd>{{ $settingsObj->{$name} ? 'Enabled' : 'Disabled' }}</dd>
                    </div>
                @endforeach
            </dl>
        @endif
    </section>
    @if ($canEdit && $tab === 'general')
        <form class="settings-card foundation-form" method="post" action="{{ route('settings.destroy') }}">
            @csrf
            @method('DELETE')
            <label class="foundation-check"><input type="checkbox" name="confirm" value="1" required> Confirm resetting all system settings</label>
            <div><button class="outline">Restore defaults</button></div>
        </form>
    @endif
</div>
@endsection
