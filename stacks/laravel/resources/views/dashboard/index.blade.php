@extends('layouts.app')

@section('title', 'Dashboard | HackZero')
@section('content')
<section class="panel" style="margin-bottom:1.5rem">
    <p class="ua-kicker">{{ auth()->user()->is_staff ? 'Platform overview' : 'Your workspace' }}</p>
    <h1 style="margin-top:0.6rem;margin-bottom:0.4rem">Welcome back, {{ auth()->user()->name }}</h1>
    <p style="margin:0;opacity:0.75">{{ auth()->user()->is_staff ? 'Workspace, settings, billing and the platform, in one place.' : 'Your workspace, kits, billing and help, in one place.' }}</p>
</section>

<div style="display:grid;gap:1.25rem;grid-template-columns:repeat(auto-fit,minmax(14rem,1fr));margin-bottom:1.5rem">
    <section class="panel">
        <p class="ua-kicker" style="margin:0 0 0.75rem">Role</p>
        <p style="font-size:1.5rem;font-weight:700;margin:0">{{ auth()->user()->is_staff ? 'Operator' : 'Member' }}</p>
        <p style="margin:0.75rem 0 0;opacity:0.65;font-size:0.85rem">{{ auth()->user()->is_staff ? 'Operator workspace' : 'Member workspace' }}</p>
    </section>
    <section class="panel">
        <p class="ua-kicker" style="margin:0 0 0.75rem">API Contract</p>
        <p style="font-size:1.5rem;font-weight:700;margin:0">/api/v1</p>
        <p style="margin:0.75rem 0 0;opacity:0.65;font-size:0.85rem">Synced across all stacks</p>
    </section>
    <section class="panel">
        <p class="ua-kicker" style="margin:0 0 0.75rem">Edition</p>
        <p style="font-size:1.5rem;font-weight:700;margin:0">Laravel</p>
        <p style="margin:0.75rem 0 0;opacity:0.65;font-size:0.85rem">Server-verified sessions</p>
    </section>
</div>

<section class="panel">
    <h2>{{ auth()->user()->is_staff ? 'Quick actions & Operator workspace' : 'Quick actions & Member workspace' }}</h2>
    <div class="actions">
    <a class="button" href="{{ route('dashboards.index') }}">Role dashboards</a>
    <a class="button outline" href="{{ route('settings.index') }}">System settings</a>
    @if (auth()->user()->is_staff)
        <a class="button outline" href="{{ route('audit_logs.index') }}">Audit logs</a>
    @endif
    <a class="button outline" href="{{ route('support.index') }}">Support tickets</a>
    <a class="button" href="{{ route('workspace.index') }}">Projects, files and notifications</a>
    <a class="button outline" href="{{ route('toolkit.index') }}">Workspace tools</a>
    <a class="button outline" href="{{ route('ai.index') }}">AI RAG &amp; provider</a>
    <a class="button outline" href="{{ route('billing.index') }}">Billing &amp; plans</a>
    @if (auth()->user()->is_staff)
        <a class="button" href="{{ route('operator') }}">Operator dashboard</a>
    @endif
    </div>
</section>
@endsection
