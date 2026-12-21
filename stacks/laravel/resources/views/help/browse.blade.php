@extends('layouts.app')
@section('title', 'Help | HackZero')
@section('content')
<div class="foundation-stack">
    @include('foundation.header', [
        'eyebrow' => 'Help centre', 'heading' => 'Help',
        'description' => 'Short answers about your account and using the platform.',
        'icon' => 'M4 19V5a2 2 0 0 1 2-2h13v18H6a2 2 0 0 1 0-4h13M8 7h7m-7 4h7',
    ])
    <form class="foundation-actions" action="{{ route('help.index') }}" method="get" role="search">
        <input type="search" name="search" value="{{ $search }}" maxlength="100" placeholder="What do you need help with?" aria-label="Search help articles">
        <button>Search</button>
        @if (auth()->check() && Route::has('support.index'))
            <a class="button outline" href="{{ route('support.index') }}">Ask us</a>
        @endif
    </form>
    <section class="panel">
        @forelse (collect($articles->items())->groupBy('category') as $category => $entries)
            <h2>{{ $category }}</h2>
            <ul class="foundation-list">
                @foreach ($entries as $article)
                    <li><a href="{{ route('help.show', $article) }}">{{ $article->title }}</a></li>
                @endforeach
            </ul>
        @empty
            <p>{{ $search === '' ? 'No articles yet.' : 'No articles match your search.' }}</p>
        @endforelse
        @include('foundation.pagination', ['items' => $articles])
    </section>
</div>
@endsection
