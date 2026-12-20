@extends('layouts.app')

@section('title', 'AI RAG & Provider | HackZero')
@section('content')
@include('layouts.page-heading', ['heading' => 'AI RAG & Provider'])
@if ($message !== '')
    <p class="panel">{{ $message }}</p>
@endif

<section class="panel">
    <h2>Provider &amp; Experimentation Config</h2>
    <p>Mode: <strong>{{ $config['mode'] }}</strong> | Key: {{ $config['hasApiKey'] ? $config['apiKeyPreview'] : 'not set (local RAG)' }}</p>
    <form method="post" action="{{ route('ai.index') }}">
        @csrf
        <input type="hidden" name="action" value="config">
        <p><label>Provider API URL <input type="text" name="api_url" value="{{ $config['apiUrl'] }}" placeholder="https://api.openai.com/v1"></label></p>
        <p><label>API Key (leave blank to keep) <input type="password" name="api_key" placeholder="sk-..."></label></p>
        <p><label>Model <input type="text" name="model" value="{{ $config['model'] }}"></label></p>
        <p><label>Top-K <input type="number" name="top_k" min="1" max="10" value="{{ $config['topK'] }}"></label></p>
        <p><label>Temperature <input type="number" step="0.1" min="0" max="2" name="temperature" value="{{ $config['temperature'] }}"></label></p>
        <p><label>Max tokens <input type="number" min="64" max="4096" name="max_tokens" value="{{ $config['maxTokens'] }}"></label></p>
        <p><label>System prompt <textarea name="system_prompt" rows="2">{{ $config['systemPrompt'] }}</textarea></label></p>
        <button class="button" type="submit">Save AI config</button>
    </form>
</section>

<section class="panel">
    <h2>RAG Knowledge Index</h2>
    <form method="post" action="{{ route('ai.index') }}">
        @csrf
        <input type="hidden" name="action" value="index">
        <p><label>Title <input type="text" name="title" required></label></p>
        <p><label>Source <input type="text" name="source" placeholder="manual"></label></p>
        <p><label>Content <textarea name="content" rows="3" required></textarea></label></p>
        <button class="button" type="submit">Index document</button>
    </form>
    <ul>
        @forelse ($documents as $doc)
            <li>
                <strong>{{ $doc->title }}</strong> ({{ $doc->source }}) — {{ \Illuminate\Support\Str::limit($doc->content, 120) }}
                <form method="post" action="{{ route('ai.index') }}" style="display:inline">
                    @csrf
                    <input type="hidden" name="action" value="delete">
                    <input type="hidden" name="doc_id" value="{{ $doc->id }}">
                    <button class="button outline" type="submit">Delete</button>
                </form>
            </li>
        @empty
            <li>No documents indexed yet.</li>
        @endforelse
    </ul>
</section>

<section class="panel">
    <h2>RAG Query &amp; Response</h2>
    <form method="post" action="{{ route('ai.index') }}">
        @csrf
        <input type="hidden" name="action" value="query">
        <p><label>Query <textarea name="query" rows="2" required></textarea></label></p>
        <button class="button" type="submit">Pull &amp; get response</button>
    </form>
    @if ($result !== null)
        <p><strong>Mode:</strong> {{ $result['mode'] }} | <strong>Model:</strong> {{ $result['model'] }}</p>
        <p>{{ $result['answer'] }}</p>
        <ul>
            @foreach ($result['sources'] as $src)
                <li>{{ $src['title'] }} ({{ $src['source'] }}, score {{ $src['score'] }})</li>
            @endforeach
        </ul>
    @endif
</section>
@endsection
