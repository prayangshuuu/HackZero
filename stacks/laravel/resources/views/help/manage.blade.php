@extends('layouts.app')
@section('title', 'Help & FAQ Portal | HackZero')
@section('content')
<div class="foundation-stack">
    @include('foundation.header', [
        'eyebrow' => 'Administration', 'heading' => 'Help & FAQ Portal',
        'description' => 'Manage knowledge base articles, drafts, publishing status, and public help content.',
        'icon' => 'M4 19V5a2 2 0 0 1 2-2h13v18H6a2 2 0 0 1 0-4h13M8 7h7m-7 4h7',
        'action' => ['url' => route('help.manage.create'), 'label' => 'Create article'],
    ])
    <section class="panel foundation-scroll">
        <h2>Knowledge base articles</h2>
        @if ($articles->isEmpty())
            <p>No articles drafted or published yet.</p>
        @else
            <table class="foundation-table">
                <thead><tr><th scope="col">Title</th><th scope="col">Category</th><th scope="col">Status</th></tr></thead>
                <tbody>
                    @foreach ($articles as $article)
                        <tr>
                            <td><a href="{{ route('help.manage.edit', $article) }}">{{ $article->title }}</a></td>
                            <td>{{ $article->category }}</td>
                            <td>{{ $article->published ? 'Published' : 'Draft' }}</td>
                        </tr>
                    @endforeach
                </tbody>
            </table>
        @endif
        @include('foundation.pagination', ['items' => $articles])
    </section>
</div>
@endsection
