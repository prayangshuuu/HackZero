@extends('layouts.app')

@section('title', 'Audit Logs | HackZero')
@section('content')
<h1>Audit Logs</h1>
<section class="panel">
    <h2>Recent platform activity</h2>
    @if ($logs->isNotEmpty())
        <ul>
            @foreach ($logs as $log)
                <li>
                    <strong>{{ $log->action }}</strong> — {{ $log->summary }}
                    ({{ $log->actor_name }}, {{ $log->resource_type }}#{{ $log->resource_id }})
                </li>
            @endforeach
        </ul>
    @else
        <p>No audit events recorded yet.</p>
    @endif
</section>
<a class="button outline" href="{{ route('dashboard') }}">Back to dashboard</a>
@endsection
