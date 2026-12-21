@extends('layouts.app')

@section('title', 'Operator dashboard | HackZero')

@push('styles')
    <link rel="stylesheet" href="{{ asset('dashboard.css') }}">
@endpush

@section('content')
@php
    $actions = [
        ['route' => 'users.index', 'tag' => 'Accounts', 'title' => 'Users', 'description' => 'Manage user accounts and platform access.'],
        ['route' => 'help.manage.index', 'tag' => 'Help', 'title' => 'Help & FAQ Portal', 'description' => 'Manage public help articles.'],
        ['route' => 'settings.index', 'tag' => 'Settings', 'title' => 'System settings', 'description' => 'Manage platform settings and feature availability.'],
        ['route' => 'support.index', 'tag' => 'Support', 'title' => 'Support queue', 'description' => 'Review open and in-progress tickets.'],
        ['route' => 'audit_logs.index', 'tag' => 'Activity', 'title' => 'Audit logs', 'description' => 'Review recorded changes to the platform.'],
        ['route' => 'billing.index', 'tag' => 'Account', 'title' => 'Billing & plans', 'description' => 'Review plans and invoices.'],
    ];
    $actions = array_filter($actions, fn ($action) => Route::has($action['route']));
@endphp
<div class="dashboard-page">
    @include('dashboard.partials.hero', [
        'eyebrow' => 'Workspace overview', 'heading' => 'System control panel',
        'description' => 'Manage platform settings, support queues, and review platform activity.',
        'links' => array_map(
            fn ($action) => ['route' => $action['route'], 'label' => $action['title']],
            array_slice($actions, 0, 2),
        ),
    ])

    @include('dashboard.partials.operator-stats')

    @if ($actions)
        <section class="dashboard-panel operator-actions">
            <h2>Quick actions</h2>
            <p>The pages you open most.</p>
            <div class="dashboard-actions">
                @foreach ($actions as $action)
                    @include('dashboard.partials.action')
                @endforeach
            </div>
        </section>
    @endif
</div>
@endsection
