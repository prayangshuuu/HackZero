@extends('layouts.app')

@section('title', 'System Settings | HackZero')
@section('content')
@php $tab = request()->query('tab', 'general'); @endphp
<section class="panel" style="margin-bottom:1.25rem">
    <p class="ua-kicker">Platform configuration</p>
    <h1 style="margin-top:0.6rem;margin-bottom:0.4rem">System Settings</h1>
    <p style="margin:0;opacity:0.75">Configure platform-wide preferences, branding, integrations, and security behaviour.</p>
</section>

<section class="panel" style="padding:0.6rem;margin-bottom:1.25rem">
    <div class="actions">
        <a class="button {{ $tab === 'general' ? '' : 'outline' }}" href="?tab=general">General</a>
        <a class="button {{ $tab === 'branding' ? '' : 'outline' }}" href="?tab=branding">Branding</a>
        <a class="button {{ $tab === 'security' ? '' : 'outline' }}" href="?tab=security">Security &amp; Integrations</a>
    </div>
</section>

<section class="panel">
    <h2>Branding and preferences</h2>
    <div style="display:grid;gap:1rem;grid-template-columns:repeat(auto-fit,minmax(13rem,1fr))">
        <div style="border:1px solid var(--line);border-radius:1rem;padding:1rem">
            <p class="ua-label" style="margin:0 0 0.35rem;opacity:0.65">App name</p>
            <strong>{{ $settingsObj->app_name }}</strong>
        </div>
        <div style="border:1px solid var(--line);border-radius:1rem;padding:1rem">
            <p class="ua-label" style="margin:0 0 0.35rem;opacity:0.65">Tagline</p>
            <strong>{{ $settingsObj->tagline }}</strong>
        </div>
        <div style="border:1px solid var(--line);border-radius:1rem;padding:1rem">
            <p class="ua-label" style="margin:0 0 0.35rem;opacity:0.65">Primary color</p>
            <strong>{{ $settingsObj->primary_color }}</strong>
        </div>
        <div style="border:1px solid var(--line);border-radius:1rem;padding:1rem">
            <p class="ua-label" style="margin:0 0 0.35rem;opacity:0.65">Support email</p>
            <strong>{{ $settingsObj->support_email }}</strong>
        </div>
        <div style="border:1px solid var(--line);border-radius:1rem;padding:1rem">
            <p class="ua-label" style="margin:0 0 0.35rem;opacity:0.65">Maintenance mode</p>
            <strong>{{ $settingsObj->maintenance_mode ? 'Enabled' : 'Disabled' }}</strong>
        </div>
        <div style="border:1px solid var(--line);border-radius:1rem;padding:1rem">
            <p class="ua-label" style="margin:0 0 0.35rem;opacity:0.65">Demo access</p>
            <strong>{{ $settingsObj->allow_demo_access ? 'Enabled' : 'Disabled' }}</strong>
        </div>
    </div>
</section>

@if (auth()->user()->is_staff)
<section class="panel">
    <h2>Update settings</h2>
    <form method="post" action="{{ route('settings.update') }}">
        @csrf
        <label>App name <input name="app_name" value="{{ $settingsObj->app_name }}" required maxlength="80"></label>
        <label>Tagline <input name="tagline" value="{{ $settingsObj->tagline }}" maxlength="160"></label>
        <label>Primary color <input name="primary_color" value="{{ $settingsObj->primary_color }}" maxlength="7"></label>
        <label>Support email <input name="support_email" type="email" value="{{ $settingsObj->support_email }}" maxlength="254"></label>
        <label><input type="checkbox" name="maintenance_mode" value="1" @checked($settingsObj->maintenance_mode)> Maintenance mode</label>
        <label><input type="checkbox" name="allow_demo_access" value="1" @checked($settingsObj->allow_demo_access)> Allow demo access</label>
        <label><input type="checkbox" name="webhooks_enabled" value="1" @checked($settingsObj->webhooks_enabled)> Webhooks enabled</label>
        <button class="button" type="submit" style="margin-top:1rem">Save settings</button>
    </form>
</section>
@endif

<div style="margin-top:1.25rem">
    <a class="button outline" href="{{ route('dashboard') }}">Back to dashboard</a>
</div>
@endsection
