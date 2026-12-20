@extends('layouts.app')

@section('title', 'Support | HackZero')
@section('content')
<section class="panel" style="margin-bottom:1.25rem">
    <p class="ua-kicker">Help &amp; queue</p>
    <h1 style="margin-top:0.6rem;margin-bottom:0.4rem">Support</h1>
    <p style="margin:0;opacity:0.75">Ask us anything. We answer here.</p>
</section>

<section class="panel">
    <h2>Ask a question</h2>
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
        <button class="button" type="submit" style="margin-top:0.75rem">Create ticket</button>
    </form>
</section>

<section class="panel">
    <h2>{{ auth()->user()->is_staff ? 'Support queue' : 'My support tickets' }}</h2>
    @if ($tickets->isNotEmpty())
        <ul class="workspace-list">
            @foreach ($tickets as $ticket)
                <li>
                    <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:0.5rem">
                        <strong>#{{ $ticket->id }} · {{ $ticket->subject }}</strong>
                        <span style="font-size:0.8rem;font-weight:700">{{ $ticket->status }} · {{ $ticket->priority }}</span>
                    </div>
                    <p style="opacity:0.75">Assigned: {{ $ticket->assigned_to_name ?? 'Unassigned' }}</p>
                    @if (auth()->user()->is_staff)
                        <form method="post" action="{{ route('support.update', $ticket->id) }}" style="display:flex;flex-wrap:wrap;gap:0.5rem;align-items:center;margin-top:0.5rem">
                            @csrf
                            <select name="status" style="max-width:12rem;margin:0">
                                <option value="open" @selected($ticket->status === 'open')>Open</option>
                                <option value="in_progress" @selected($ticket->status === 'in_progress')>In progress</option>
                                <option value="resolved" @selected($ticket->status === 'resolved')>Resolved</option>
                                <option value="closed" @selected($ticket->status === 'closed')>Closed</option>
                            </select>
                            <input name="assigned_to_name" value="{{ $ticket->assigned_to_name }}" placeholder="Assign staff name" style="max-width:14rem;margin:0">
                            <button class="button outline" type="submit">Update queue</button>
                        </form>
                    @endif
                </li>
            @endforeach
        </ul>
    @else
        <p style="opacity:0.75">No questions yet. Write to us above and we'll help.</p>
    @endif
</section>

<div style="margin-top:1.25rem">
    <a class="button outline" href="{{ route('dashboard') }}">Back to dashboard</a>
</div>
@endsection
