@extends('layouts.app')

@section('title', 'Dashboard | HackZero')

@push('styles')
    <link rel="stylesheet" href="{{ asset('dashboard.css') }}">
@endpush

@section('content')
@php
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
    $actions = array_filter($actions, fn ($action) => Route::has($action['route']));
    $shortcuts = array_filter($shortcuts, fn ($shortcut) => Route::has($shortcut['route']));
    $heroLinks = [];
    if (Route::has('workspace.index')) {
        $heroLinks[] = ['route' => 'workspace.index', 'label' => 'Open workspace'];
    }
    if (Route::has('toolkit.tasks')) {
        $heroLinks[] = ['route' => 'toolkit.tasks', 'label' => 'Tasks'];
    }
@endphp
<div class="dashboard-page">
    @include('dashboard.partials.hero', [
        'eyebrow' => 'Workspace overview',
        'heading' => 'Member workspace',
        'description' => 'Your projects, tasks and what needs your attention today.',
        'links' => $heroLinks,
    ])

    @include('dashboard.partials.attention')
    @include('dashboard.partials.member-stats')
    @include('dashboard.partials.workspace-overview')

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
                    <h2>Workspace shortcuts</h2>
                    <p>Find account details and platform settings.</p>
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
