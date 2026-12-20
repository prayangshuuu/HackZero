@extends('layouts.app')

@section('title', 'Role-Based Dashboards | HackZero')

@push('styles')
    <link rel="stylesheet" href="{{ asset('dashboard.css') }}">
@endpush

@section('content')
<div class="dashboard-page">
    @include('dashboard.partials.hero', [
        'eyebrow' => 'Workspace activity', 'heading' => 'Role-Based Dashboards',
        'description' => 'Signed in as '.auth()->user()->name.'.',
        'links' => [
            ['route' => 'dashboard', 'label' => 'Back to dashboard'],
            ...($operator ? [['route' => 'operator', 'label' => 'Operator console']] : []),
        ],
    ])

    <section class="dashboard-page">
        <h2>User Dashboard</h2>
        @include('dashboard.partials.member-stats')
    </section>
    @if ($operator)
        <section class="dashboard-page">
            <h2>Admin Dashboard</h2>
            @include('dashboard.partials.operator-stats')
        </section>
    @endif
</div>
@endsection
