@extends('layouts.app')

@section('title', 'Dashboard | HackZero')
@section('content')
<h1>Dashboard</h1>
<section class="panel">
    <h2>{{ auth()->user()->is_staff ? 'Operator workspace' : 'Member workspace' }}</h2>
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
</section>
@endsection
