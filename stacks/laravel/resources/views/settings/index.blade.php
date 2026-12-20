@extends('layouts.app')

@section('title', 'System Settings | HackZero')
@section('content')
<h1>System Settings</h1>
<section class="panel">
    <h2>Branding and preferences</h2>
    <ul>
        <li>App name: {{ $settingsObj->app_name }}</li>
        <li>Tagline: {{ $settingsObj->tagline }}</li>
        <li>Primary color: {{ $settingsObj->primary_color }}</li>
        <li>Support email: {{ $settingsObj->support_email }}</li>
        <li>Maintenance mode: {{ $settingsObj->maintenance_mode ? 'Enabled' : 'Disabled' }}</li>
        <li>Demo access: {{ $settingsObj->allow_demo_access ? 'Enabled' : 'Disabled' }}</li>
    </ul>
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
        <button class="button" type="submit">Save settings</button>
    </form>
</section>
@endif
<a class="button outline" href="{{ route('dashboard') }}">Back to dashboard</a>
@endsection
