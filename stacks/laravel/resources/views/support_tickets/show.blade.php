@extends('layouts.app')
@section('title', $ticket->subject.' | HackZero')
@section('content')
<div class="foundation-stack">
    @include('foundation.header', [
        'eyebrow' => 'Support', 'heading' => $ticket->subject,
        'description' => '#'.$ticket->id.' · '.str_replace('_', ' ', $ticket->status),
        'icon' => 'M21 11.5a8 8 0 0 1-8 8h-1.5L5 22v-4.5a8 8 0 1 1 16-6z',
        'action' => ['url' => route('support.index'), 'label' => 'All tickets'],
    ])
    <form method="post" action="{{ route('support.content', $ticket->id) }}" class="panel foundation-form">
        @csrf
        @method('PATCH')
        <label>Subject <input name="subject" maxlength="160" required value="{{ old('subject', $ticket->subject) }}"></label>
        <label>Description <textarea name="description" maxlength="4000" required>{{ old('description', $ticket->description) }}</textarea></label>
        <div><button>Save ticket</button></div>
    </form>
    <form method="post" action="{{ route('support.destroy', $ticket->id) }}" class="panel foundation-form">
        @csrf
        @method('DELETE')
        <label class="foundation-check"><input type="checkbox" name="confirm" value="1" required> Confirm permanent deletion of this ticket</label>
        <div><button class="outline">Delete ticket</button></div>
    </form>
</div>
@endsection
