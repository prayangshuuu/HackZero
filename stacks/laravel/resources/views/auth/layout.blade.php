<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="referrer" content="no-referrer">
    <meta name="theme-color" content="#FFF8F3">
    <title>@yield('title') | {{ request()->attributes->get('platformBranding')?->name ?? config('app.name') }}</title>
    <link rel="icon" href="{{ asset('auth/mark-coral.svg') }}">
    <link rel="preload" href="{{ asset('fonts/manrope-400.woff2') }}" as="font" type="font/woff2" crossorigin>
    <link rel="preload" href="{{ asset('fonts/manrope-600.woff2') }}" as="font" type="font/woff2" crossorigin>
    <link rel="preload" href="{{ asset('fonts/manrope-700.woff2') }}" as="font" type="font/woff2" crossorigin>
    <script src="{{ asset('site.js') }}"></script>
    <link rel="stylesheet" href="{{ asset('site.css') }}">
    <link rel="stylesheet" href="{{ asset('auth.css') }}">
    <script src="{{ asset('auth.js') }}" defer></script>
</head>
<body class="auth-page" @if ($brandingColor = request()->attributes->get('platformBranding')?->accent) style="--platform-accent: {{ $brandingColor }}" @endif>
@php
    $links = [
        route('home') => 'Overview',
        url('/health') => 'Health',
        url('/api/v1/health') => 'API v1',
    ];
    $footerLinks = [
        route('home') => 'Home',
        url('/health') => 'System health',
        url('/api/v1/health') => 'API v1',
    ];
    if (Route::has('help.index')) {
        $footerLinks[route('help.index')] = 'Help';
    }
@endphp
<a class="skip" href="#main">Skip to content</a>
<header class="auth-header">
    <nav aria-label="Primary">
        <a class="auth-brand" href="{{ route('home') }}" aria-label="{{ request()->attributes->get('platformBranding')?->name ?? config('app.name') }} home">
            <img class="auth-mark-light" src="{{ asset('auth/mark-jet.svg') }}" width="28" height="28" alt="">
            <img class="auth-mark-dark" src="{{ asset('auth/mark-coral.svg') }}" width="28" height="28" alt="">
            <span>{{ request()->attributes->get('platformBranding')?->name ?? config('app.name') }}<span style="color: var(--coral)">.</span></span>
        </a>
        <div class="auth-nav-links">
            @foreach ($links as $href => $label)
                <a href="{{ $href }}">{{ $label }}</a>
            @endforeach
        </div>
        <div class="auth-actions">
            <button class="auth-theme" type="button" data-theme-toggle aria-label="Switch color mode" hidden>
                <svg class="auth-mark-light" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>
                <svg class="auth-mark-dark" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41m0-14.14-1.41 1.41M6.34 17.66l-1.41 1.41"/></svg>
            </button>
            <div class="auth-desktop-actions">@include('auth.navigation-actions')</div>
            <button class="auth-menu-toggle" data-auth-menu type="button" aria-controls="auth-mobile-nav" aria-expanded="false" aria-label="Toggle navigation">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
            </button>
        </div>
    </nav>
    <div id="auth-mobile-nav" class="auth-mobile-nav" hidden>
        @foreach ($links as $href => $label)
            <a href="{{ $href }}">{{ $label }}</a>
        @endforeach
        <div class="auth-mobile-actions">@include('auth.navigation-actions')</div>
    </div>
</header>
<main id="main" class="{{ isset($figure) ? 'auth-grid' : 'auth-centered' }}">
    <section class="auth-panel" aria-labelledby="auth-title">
        @yield('form')
    </section>
    @isset($figure)
        @include('auth.figure', ['registering' => $figure === 'register'])
    @endisset
</main>
<footer class="auth-footer">
    <div>
        <nav aria-label="Footer">
            @foreach ($footerLinks as $href => $label)
                <a href="{{ $href }}">{{ $label }}</a>
            @endforeach
            <span class="auth-support">Free-tier-first · Server-verified sessions</span>
        </nav>
        <p>© {{ date('Y') }} HackZero. Modular hackathon boilerplate across TypeScript, Django, Laravel &amp; Flutter.</p>
    </div>
</footer>
</body>
</html>
