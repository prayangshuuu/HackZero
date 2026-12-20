<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>@yield('title', 'HackZero')</title>
    <link rel="stylesheet" href="{{ asset('site.css') }}">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header>
    <nav aria-label="Primary">
        <a class="brand" href="{{ route('home') }}">HackZero</a>
        <div class="actions">
            <a href="{{ route('dashboard') }}">Dashboard</a>
            @auth
                <form method="post" action="{{ route('logout') }}">
                    @csrf
                    <button class="outline" type="submit">Sign out</button>
                </form>
            @else
                <a class="button outline" href="{{ route('login') }}">Sign in</a>
            @endauth
        </div>
    </nav>
</header>
<main id="main">
    @if (session('status'))
        <p class="notice" role="status">{{ session('status') }}</p>
    @endif
    @yield('content')
</main>
</body>
</html>
