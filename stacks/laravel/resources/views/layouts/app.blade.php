<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="theme-color" content="#FFF8F3">
    <title>@yield('title', request()->attributes->get('platformBranding')?->name ?? 'HackZero')</title>
    <script src="{{ asset('site.js') }}"></script>
    <link rel="stylesheet" href="{{ asset('site.css') }}">
    @auth
        <link rel="stylesheet" href="{{ asset('navigation.css') }}">
        <script src="{{ asset('navigation.js') }}" defer></script>
    @endauth
    @stack('styles')
</head>
<body @if ($brandingColor = request()->attributes->get('platformBranding')?->accent) style="--platform-accent: {{ $brandingColor }}" @endif>
<a class="skip" href="#main">Skip to content</a>
@auth
    @include('layouts.navigation')
@else
    <header class="public-header">
        <nav aria-label="Primary">
            <a class="brand" href="{{ route('home') }}">{{ request()->attributes->get('platformBranding')?->name ?? 'HackZero' }}</a>
            <div class="actions">
                @include('layouts.theme-toggle')
                @if (Route::has('login'))
                    <a class="button outline" href="{{ route('login') }}">Sign in</a>
                    @if (Route::has('register'))
                        <a class="button" href="{{ route('register') }}">Create account</a>
                    @endif
                @endif
            </div>
        </nav>
    </header>
@endauth
<main id="main" tabindex="-1" @auth class="app-main" @endauth>
    @if (session('status'))
        <p class="notice" role="status">{{ session('status') }}</p>
    @endif
    @yield('content')
</main>
@auth
    @include('layouts.app-footer')
@else
<footer class="site-footer">
    <a class="brand" href="{{ route('home') }}">{{ request()->attributes->get('platformBranding')?->name ?? 'HackZero' }}</a>
    <a href="{{ url('/health') }}">System health</a>
</footer>
@endauth
</body>
</html>
