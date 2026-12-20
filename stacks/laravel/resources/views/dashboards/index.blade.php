@extends('layouts.app')

@section('title', 'Role-Based Dashboards | HackZero')
@section('content')
<h1>Role-Based Dashboards</h1>
<section class="panel">
    <h2>User Dashboard</h2>
    <p>Signed in as <strong>{{ auth()->user()->name }}</strong> ({{ auth()->user()->is_staff ? 'admin' : 'user' }}).</p>
    <ul>
        <li>My projects: {{ $myProjects }}</li>
        <li>My tasks: {{ $myTasks }}</li>
        <li>My open support tickets: {{ $myOpenTickets }}</li>
    </ul>
</section>
@if (auth()->user()->is_staff)
<section class="panel">
    <h2>Admin Dashboard</h2>
    <p>Platform-wide operational overview for staff.</p>
    <ul>
        <li>Open &amp; in-progress support queue: {{ $allOpenTickets }}</li>
        <li>Audit log events: {{ $auditEvents }}</li>
    </ul>
    <a class="button outline" href="{{ route('operator') }}">Operator console</a>
</section>
@endif
<a class="button outline" href="{{ route('dashboard') }}">Back to dashboard</a>
@endsection
