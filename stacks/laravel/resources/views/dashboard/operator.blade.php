@extends('layouts.app')

@section('title', 'Operator dashboard | HackZero')

@push('styles')
    <link rel="stylesheet" href="{{ asset('dashboard.css') }}">
@endpush

@section('content')
@php
    $actions = [
        ['route' => 'settings.index', 'tag' => 'Settings', 'title' => 'System settings', 'description' => 'Manage platform settings and feature availability.'],
        ['route' => 'support.index', 'tag' => 'Support', 'title' => 'Support queue', 'description' => 'Review open and in-progress tickets.'],
        ['route' => 'audit_logs.index', 'tag' => 'Activity', 'title' => 'Audit logs', 'description' => 'Review recorded changes to the platform.'],
    ];
    $actions = array_filter($actions, fn ($action) => Route::has($action['route']));
@endphp
<div class="dashboard-page">
    @include('dashboard.partials.hero', [
        'eyebrow' => 'Platform overview', 'heading' => 'Operator dashboard',
        'description' => 'Review accounts and platform activity.',
        'links' => [['route' => 'dashboard', 'label' => 'Back to dashboard']],
    ])

    @include('dashboard.partials.operator-stats')

    @if ($actions)
        <section class="dashboard-panel">
            <h2>Quick actions</h2>
            <p>Manage the platform from one place.</p>
            <div class="dashboard-actions">
                @foreach ($actions as $action)
                    @include('dashboard.partials.action')
                @endforeach
            </div>
        </section>
    @endif
</div>
@endsection
