@extends('layouts.app')
@section('title', ($article ? 'Edit article' : 'Create article').' | HackZero')
@section('content')
<div class="foundation-stack">
    @include('foundation.header', [
        'eyebrow' => 'Help & FAQ Portal', 'heading' => $article ? 'Edit article' : 'Create article',
        'description' => 'Write an answer that can be reused in the help centre.',
        'icon' => 'M4 19V5a2 2 0 0 1 2-2h13v18H6a2 2 0 0 1 0-4h13M8 7h7m-7 4h7',
        'action' => ['url' => route('help.manage.index'), 'label' => 'All articles'],
    ])
    <form class="panel foundation-form" method="post" action="{{ $article ? route('help.manage.update', $article) : route('help.manage.store') }}">
        @csrf
        @if ($article) @method('PUT') @endif
        <label>Title <input name="title" required maxlength="160" value="{{ old('title', $article?->title) }}"></label>
        <label>Category <input name="category" required maxlength="80" value="{{ old('category', $article?->category) }}"></label>
        <label>Answer <textarea name="body" required maxlength="12000">{{ old('body', $article?->body) }}</textarea></label>
        <input name="published" type="hidden" value="0">
        <label class="foundation-check"><input name="published" type="checkbox" value="1" @checked(old('published', $article?->published))> Publish in the help centre</label>
        <div><button>{{ $article ? 'Save changes' : 'Create article' }}</button></div>
    </form>
    @if ($article)
        <form class="panel foundation-form" method="post" action="{{ route('help.manage.destroy', $article) }}">
            @csrf
            @method('DELETE')
            <label class="foundation-check"><input type="checkbox" name="confirm" value="1" required> Confirm permanent deletion of this article</label>
            <div><button class="outline">Delete article</button></div>
        </form>
    @endif
</div>
@endsection
