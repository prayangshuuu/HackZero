@extends('layouts.app')
@section('title', 'Branding | HackZero')
@section('content')
<div class="foundation-stack">
    @include('foundation.header', [
        'eyebrow' => 'Platform', 'heading' => 'Branding',
        'description' => 'Set the platform name, tagline, and accent used in the public and signed-in layouts.',
        'icon' => 'M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 1-3.7 1 1 0 0 1 .5-1.8H17a4 4 0 0 0 4-4c0-4.7-4-8.5-9-8.5zM7.5 9h.01M11 6.5h.01M15 7.5h.01M17.5 11h.01',
    ])
    <form method="post" action="{{ route('branding.update') }}" class="panel foundation-form">
        @csrf
        @method('PUT')
        <label>Platform name <input name="name" maxlength="80" required value="{{ old('name', $branding?->name ?? config('app.name')) }}"></label>
        <label>Tagline <input name="tagline" maxlength="160" value="{{ old('tagline', $branding?->tagline) }}"></label>
        <label>Accent <input name="accent" type="color" required value="{{ old('accent', $branding?->accent ?? '#ff7f50') }}"></label>
        <div><button>Save branding</button></div>
    </form>
    @if ($branding)
        <form method="post" action="{{ route('branding.destroy') }}" class="panel foundation-form">
            @csrf
            @method('DELETE')
            <label class="foundation-check"><input type="checkbox" name="confirm" value="1" required> Confirm restoring the original branding</label>
            <div><button class="outline">Restore defaults</button></div>
        </form>
    @endif
</div>
@endsection
