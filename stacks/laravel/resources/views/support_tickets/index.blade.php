@extends('layouts.app')

@section('title', 'Support Tickets | HackZero')
@section('content')
<h1>Support Tickets</h1>
<section class="panel">
    <h2>Submit a support request</h2>
    <form method="post" action="{{ route('support.store') }}">
        @csrf
        <label>Subject <input name="subject" required maxlength="160"></label>
        <label>Description <textarea name="description" required maxlength="4000"></textarea></label>
        <label>Priority
            <select name="priority">
                <option value="low">Low</option>
                <option value="medium" selected>Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
            </select>
        </label>
        <button class="button" type="submit">Create ticket</button>
    </form>
</section>
<section class="panel">
    <h2>{{ auth()->user()->is_staff ? 'Support queue' : 'My support tickets' }}</h2>
    @if ($tickets->isNotEmpty())
        <ul>
            @foreach ($tickets as $ticket)
                <li>
                    <strong>{{ $ticket->subject }}</strong> ({{ $ticket->status }} / {{ $ticket->priority }}) — Assigned: {{ $ticket->assigned_to_name ?? 'Unassigned' }}
                    @if (auth()->user()->is_staff)
                        <form method="post" action="{{ route('support.update', $ticket->id) }}">
                            @csrf
                            <select name="status">
                                <option value="open" @selected($ticket->status === 'open')>Open</option>
                                <option value="in_progress" @selected($ticket->status === 'in_progress')>In progress</option>
                                <option value="resolved" @selected($ticket->status === 'resolved')>Resolved</option>
                                <option value="closed" @selected($ticket->status === 'closed')>Closed</option>
                            </select>
                            <input name="assigned_to_name" value="{{ $ticket->assigned_to_name }}" placeholder="Assign staff name">
                            <button class="button outline" type="submit">Update queue</button>
                        </form>
                    @endif
                </li>
            @endforeach
        </ul>
    @else
        <p>No support tickets yet.</p>
    @endif
</section>
<a class="button outline" href="{{ route('dashboard') }}">Back to dashboard</a>
@endsection
