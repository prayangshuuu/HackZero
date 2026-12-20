@extends('layouts.app')

@section('title', 'Workspace tools | HackZero')
@section('content')
@include('layouts.page-heading', ['heading' => 'Workspace tools', 'description' => 'Review workspace activity and open your utilities.'])
<div class="actions">
    <a class="button" href="{{ route('toolkit.tasks') }}">Tasks</a>
    <a class="button outline" href="{{ route('toolkit.text') }}">Text and JSON</a>
</div>
<h2>Workspace activity</h2>
<div class="columns">
    @foreach ($metrics as $label => $count)
        <section class="panel">
            <h3>{{ $label }}</h3>
            <p class="metric">{{ $count }}</p>
        </section>
    @endforeach
</div>
@endsection
