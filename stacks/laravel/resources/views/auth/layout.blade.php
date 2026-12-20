<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="theme-color" content="#FFF8F3">
    <title>@yield('title') | HackZero</title>
    <script src="{{ asset('site.js') }}"></script>
    <link rel="stylesheet" href="{{ asset('site.css') }}">
    <link rel="stylesheet" href="{{ asset('auth.css') }}">
    <script src="{{ asset('auth.js') }}" defer></script>
</head>
<body class="auth-page">
<a class="skip" href="#main">Skip to content</a>
<header class="auth-header">
    <nav aria-label="Primary">
        <a class="auth-brand" href="{{ route('home') }}">HackZero</a>
        <div class="auth-actions">
            @include('layouts.theme-toggle')
            @if (request()->routeIs('register'))
                <a href="{{ route('login') }}">Sign in</a>
            @else
                <a class="auth-start" href="{{ route('register') }}">Start free</a>
            @endif
        </div>
    </nav>
</header>
<main id="main" class="auth-grid">
    <section class="auth-panel" aria-labelledby="auth-title">
        @yield('form')
    </section>
    @include('auth.figure', ['registering' => request()->routeIs('register')])
</main>
<footer class="auth-footer">
    <a href="{{ route('home') }}">HackZero</a>
</footer>
</body>
</html>
