@extends('layouts.app')
@section('title', $article->title.' | HackZero')
@section('content')
<div class="foundation-stack">
    @include('foundation.header', [
        'eyebrow' => 'Help centre', 'heading' => $article->title, 'description' => $article->category,
        'icon' => 'M4 19V5a2 2 0 0 1 2-2h13v18H6a2 2 0 0 1 0-4h13M8 7h7m-7 4h7',
        'action' => ['url' => route('help.index'), 'label' => 'All articles'],
    ])
    <article class="panel foundation-article">{{ $article->body }}</article>
</div>
@endsection
