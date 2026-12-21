@auth
    <a class="auth-start" href="{{ route('dashboard') }}">Dashboard</a>
@else
    <a class="auth-sign-in" href="{{ route('login') }}">Sign in</a>
    @if (Route::has('register'))
        <a class="auth-start" href="{{ route('register') }}">Start free</a>
    @endif
@endauth
