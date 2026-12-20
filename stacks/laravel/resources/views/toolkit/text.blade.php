@extends('layouts.app')

@section('title', 'Text and JSON | HackZero')
@section('content')
@include('layouts.page-heading', ['heading' => 'Text and JSON'])
@if ($errors->any())
    <ul class="error" role="alert">
        @foreach ($errors->all() as $error)
            <li>{{ $error }}</li>
        @endforeach
    </ul>
@endif
<section class="panel">
    <form method="post" action="{{ route('toolkit.text') }}">
        @csrf
        <label for="text">Text or JSON</label>
        <textarea name="text" id="text" rows="8" maxlength="12000" required>{{ $text }}</textarea>
        <button type="submit">Inspect text</button>
    </form>
    @if ($result)
        <p role="status">{{ $result->lines }} lines · {{ $result->words }} words</p>
        @if ($result->json !== null)<pre><code>{{ $result->json }}</code></pre>@endif
    @endif
</section>
@endsection
