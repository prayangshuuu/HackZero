@pushOnce('styles')
    <link rel="stylesheet" href="{{ asset('foundation.css') }}">
@endPushOnce

<section class="settings-hero" aria-labelledby="foundation-heading">
    <div class="settings-hero-tile" aria-hidden="true">
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="{{ $icon }}"/></svg>
    </div>
    <div class="settings-hero-copy">
        <p class="settings-eyebrow">{{ $eyebrow }}</p>
        <h1 id="foundation-heading">{{ $heading }}</h1>
        <p>{{ $description }}</p>
        @if (isset($action))
            <a class="button" href="{{ $action['url'] }}">{{ $action['label'] }}</a>
        @endif
    </div>
</section>
@if ($errors->any())
    <ul class="notice" role="alert">
        @foreach ($errors->all() as $message)
            <li>{{ $message }}</li>
        @endforeach
    </ul>
@endif
