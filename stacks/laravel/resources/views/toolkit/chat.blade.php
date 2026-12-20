@extends('layouts.app')

@section('title', 'Workspace chat | HackZero')
@section('content')
<h1>Workspace chat</h1>
@if ($errors->any())
    <ul class="error" role="alert">
        @foreach ($errors->all() as $error)
            <li>{{ $error }}</li>
        @endforeach
    </ul>
@endif
<section class="panel">
    <p>Ask for help planning, testing, or presenting a project. Messages are not stored.</p>
    <form method="post" action="{{ route('toolkit.chat') }}">
        @csrf
        <label for="message">Message</label>
        <textarea name="message" id="message" rows="4" maxlength="1000" required></textarea>
        <div class="actions">
            <button name="mode" value="local">Get local guidance</button>
            @if ($providerEnabled)
                <button class="outline" name="mode" value="provider">Send to OpenAI</button>
            @endif
        </div>
    </form>
    @if ($reply !== null)
        <section aria-label="Reply">
            <h2>Reply</h2>
            <p class="reply">{{ $reply }}</p>
        </section>
    @endif
</section>
@endsection
