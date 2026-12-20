@extends('layouts.app')

@section('title', 'Edit project | HackZero')
@section('content')
@include('layouts.page-heading', ['heading' => 'Edit project'])
<section class="panel">
    <form method="post" action="{{ route('workspace.projects.update', $project->id) }}">
        @csrf
        @method('PUT')
        <label for="title">Title</label>
        <input id="title" name="title" maxlength="100" required value="{{ old('title', $project->title) }}">
        @error('title') <p class="error" role="alert">{{ $message }}</p> @enderror
        <label for="notes">Notes</label>
        <textarea id="notes" name="notes" rows="3" maxlength="1000">{{ old('notes', $project->notes) }}</textarea>
        @error('notes') <p class="error" role="alert">{{ $message }}</p> @enderror
        <div class="actions">
            <button type="submit">Save changes</button>
            <a class="button outline" href="{{ route('workspace.index') }}">Cancel</a>
        </div>
    </form>
</section>
@endsection
