@extends('layouts.app')

@section('title', 'Workspace | HackZero')
@section('content')
@include('layouts.page-heading', ['heading' => 'Workspace', 'description' => 'Manage your projects, private files, and notifications.'])
@if ($errors->any())
    <ul class="error" role="alert">
        @foreach ($errors->all() as $error)
            <li>{{ $error }}</li>
        @endforeach
    </ul>
@endif
<div class="columns">
    <section class="panel">
        <h2>Projects</h2>
        <form method="post" action="{{ route('workspace.projects.create') }}">
            @csrf
            <label for="title">Title</label>
            <input name="title" id="title" maxlength="100" value="{{ old('title') }}" required>
            <label for="notes">Notes</label>
            <textarea name="notes" id="notes" rows="3" maxlength="1000">{{ old('notes') }}</textarea>
            <button type="submit">Add project</button>
        </form>
        <ul class="workspace-list">
            @forelse ($projects as $project)
                <li>
                    <strong>{{ $project->title }}</strong>
                    @if ($project->notes)<p>{{ $project->notes }}</p>@endif
                    <div class="actions">
                        <a class="button outline" href="{{ route('workspace.projects.edit', $project->id) }}">Edit project</a>
                        <form method="post" action="{{ route('workspace.projects.delete', $project->id) }}">
                            @csrf
                            @method('DELETE')
                            <button class="outline" type="submit">Delete project</button>
                        </form>
                    </div>
                </li>
            @empty
                <li>No projects yet.</li>
            @endforelse
        </ul>
    </section>
    <section class="panel">
        <h2>Private files</h2>
        <form method="post" enctype="multipart/form-data" action="{{ route('workspace.files.upload') }}">
            @csrf
            <label for="file">File (up to 256 KiB)</label>
            <input id="file" name="file" type="file" required>
            <button type="submit">Upload file</button>
        </form>
        <ul class="workspace-list">
            @forelse ($files as $file)
                <li class="actions">
                    <a href="{{ route('workspace.files.download', $file->id) }}">{{ $file->name }}</a>
                    <form method="post" action="{{ route('workspace.files.delete', $file->id) }}">
                        @csrf
                        @method('DELETE')
                        <button class="outline" type="submit">Delete file</button>
                    </form>
                </li>
            @empty
                <li>No files uploaded.</li>
            @endforelse
        </ul>
    </section>
    <section class="panel">
        <h2>Email</h2>
        <form method="post" action="{{ route('workspace.email') }}">
            @csrf
            <label for="message">Test message</label>
            <textarea name="message" id="message" rows="4" maxlength="500" required>{{ old('message') }}</textarea>
            <div class="actions">
                <button name="intent" value="preview">Save preview</button>
                @if ($canDeliver)
                    <button class="outline" name="intent" value="deliver">Send to configured recipient</button>
                @endif
            </div>
        </form>
    </section>
    <section class="panel">
        <h2 id="notifications">Notifications</h2>
        <ul class="workspace-list">
            @forelse ($notifications as $notice)
                <li>
                    <strong>{{ $notice->kind }}</strong> · {{ $notice->read ? 'Read' : 'Unread' }}
                    <p>{{ $notice->text }}</p>
                </li>
            @empty
                <li>No notifications yet.</li>
            @endforelse
        </ul>
        @if ($notifications->contains(fn ($notice) => ! $notice->read))
            <form method="post" action="{{ route('workspace.notifications.read') }}">
                @csrf
                <button class="outline">Mark all read</button>
            </form>
        @endif
    </section>
</div>
@endsection
