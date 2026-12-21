@extends('layouts.app')

@section('title', 'Dashboard | HackZero')

@push('styles')
    <link rel="stylesheet" href="{{ asset('dashboard.css') }}">
@endpush

@section('content')
@php
    $actions = [
        ['route' => 'ai.index', 'tag' => 'AI', 'title' => 'AI RAG & provider', 'description' => 'Ask questions and browse the document tools.'],
        ['route' => 'support.index', 'tag' => 'Support', 'title' => 'Support tickets', 'description' => 'Open a request or check on an existing ticket.'],
    ];
    $shortcuts = [
        ['route' => 'settings.index', 'title' => 'System settings', 'description' => 'Review platform configuration.', 'icon' => 'M4 7h16M4 17h16M8 4v6m8 4v6'],
    ];
    $actions = array_filter($actions, fn ($action) => Route::has($action['route']));
    $shortcuts = array_filter($shortcuts, fn ($shortcut) => Route::has($shortcut['route']));
@endphp
<div class="dashboard-page">
    @include('dashboard.partials.hero', [
        'eyebrow' => 'Account overview',
        'heading' => 'Dashboard',
        'description' => 'Review your account and support activity.',
        'links' => [],
    ])

    @include('dashboard.partials.attention')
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
                    <h2>Account and settings</h2>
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
