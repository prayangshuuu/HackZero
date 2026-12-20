@extends('layouts.app')

@section('title', 'Tasks | HackZero')
@section('content')
@include('layouts.page-heading', ['heading' => 'Tasks'])
@if ($errors->any())
    <ul class="error" role="alert">
        @foreach ($errors->all() as $error)
            <li>{{ $error }}</li>
        @endforeach
    </ul>
@endif
<section class="panel">
    <form method="post" action="{{ route('toolkit.tasks.create') }}">
        @csrf
        <label for="title">Task</label>
        <input name="title" id="title" maxlength="120" value="{{ old('title') }}" required>
        <button type="submit">Add task</button>
    </form>
    <ul class="workspace-list">
        @forelse ($tasks as $task)
            <li>
                @if ($task->done)
                    <p><s>{{ $task->title }}</s> · Done</p>
                @else
                    <p>{{ $task->title }}</p>
                @endif
                <form class="actions" method="post" action="{{ route('toolkit.tasks.action', $task->id) }}">
                    @csrf
                    @if ($task->done)
                        <button class="outline" name="intent" value="reopen">Reopen</button>
                    @else
                        <button class="outline" name="intent" value="complete">Complete</button>
                    @endif
                    <button class="outline" name="intent" value="delete">Delete task</button>
                </form>
            </li>
        @empty
            <li>No tasks yet.</li>
        @endforelse
    </ul>
</section>
@endsection
