@extends('layouts.app')

@section('title', 'Dashboard | HackZero')

@push('styles')
    <link rel="stylesheet" href="{{ asset('dashboard.css') }}">
@endpush

@section('content')
@php
    $user = auth()->user();
    $actions = [
        ['route' => 'workspace.index', 'tag' => 'Workspace', 'title' => 'Projects, files and notifications', 'description' => 'Manage your projects and their attachments.'],
        ['route' => 'toolkit.index', 'tag' => 'Toolkit', 'title' => 'Workspace tools', 'description' => 'Track tasks and inspect text.'],
        ['route' => 'ai.index', 'tag' => 'AI', 'title' => 'AI RAG & provider', 'description' => 'Ask questions and browse the document tools.'],
        ['route' => 'support.index', 'tag' => 'Support', 'title' => 'Support tickets', 'description' => 'Open a request or check on an existing ticket.'],
    ];
    $shortcuts = [
        ['route' => 'dashboards.index', 'title' => 'Role dashboards', 'description' => 'Review your workspace activity.', 'icon' => 'M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z'],
        ['route' => 'settings.index', 'title' => 'System settings', 'description' => 'Review platform configuration.', 'icon' => 'M4 7h16M4 17h16M8 4v6m8 4v6'],
        ['route' => 'billing.index', 'title' => 'Billing & plans', 'description' => 'View your existing plans and invoices.', 'icon' => 'M3 7h18v11H3zM3 10h18M7 14h3'],
    ];
    if ($user->is_staff) {
        $shortcuts[] = ['route' => 'audit_logs.index', 'title' => 'Audit logs', 'description' => 'Review platform changes.', 'icon' => 'M5 3h10l4 4v14H5zM9 12h6m-6 4h6'];
        $shortcuts[] = ['route' => 'operator', 'title' => 'Operator dashboard', 'description' => 'Open the platform overview.', 'icon' => 'M12 22s7-3.2 7-10V5l-7-3-7 3v7c0 6.8 7 10 7 10zM9 12l2 2 4-4'];
    }
    $actions = array_filter($actions, fn ($action) => Route::has($action['route']));
    $shortcuts = array_filter($shortcuts, fn ($shortcut) => Route::has($shortcut['route']));
    $heroLinks = [];
    if (Route::has('workspace.index')) {
        $heroLinks[] = ['route' => 'workspace.index', 'label' => 'Open workspace'];
    }
    if ($user->is_staff) {
        $heroLinks[] = ['route' => 'operator', 'label' => 'Operator dashboard'];
    }
@endphp
<div class="dashboard-page">
    @include('dashboard.partials.hero', [
        'eyebrow' => $user->is_staff ? 'Platform overview' : 'Member workspace',
        'heading' => 'Welcome back,', 'name' => $user->name,
        'description' => $user->is_staff
            ? 'Manage your workspace and review platform activity.'
            : 'Your projects, tasks and support requests.',
        'links' => $heroLinks,
    ])

    @include('dashboard.partials.member-stats')

    @if ($actions || $shortcuts)
        <div class="dashboard-panels">
            @if ($actions)
                <section class="dashboard-panel">
                    <h2>Quick actions</h2>
                    <p>Open the tools you use every day.</p>
                    <div class="dashboard-actions">
                        @foreach ($actions as $action)
                            @include('dashboard.partials.action')
                        @endforeach
                    </div>
                </section>
            @endif
            @if ($shortcuts)
                <section class="dashboard-panel">
                    <h2>{{ $user->is_staff ? 'Platform management' : 'Workspace shortcuts' }}</h2>
                    <p>{{ $user->is_staff ? 'Review system and account activity.' : 'Find account details and platform settings.' }}</p>
                    <div class="dashboard-shortcuts">
                        @foreach ($shortcuts as $shortcut)
                            @include('dashboard.partials.shortcut')
                        @endforeach
                    </div>
                </section>
            @endif
        </div>
    @endif
</div>
@endsection
