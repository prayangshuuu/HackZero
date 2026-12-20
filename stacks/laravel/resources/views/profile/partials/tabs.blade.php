<nav class="profile-tabs" aria-label="Account settings">
    @foreach ([
        ['Account', 'profile.edit', 'profile.edit'],
        ['Security', 'profile.security', 'profile.security'],
        ['API tokens', 'api-tokens.index', 'api-tokens.*'],
        ['Webhooks', 'webhooks.index', 'webhooks.*'],
    ] as [$label, $route, $pattern])
        @if (Route::has($route))
            <a href="{{ route($route) }}" @if(request()->routeIs($pattern)) aria-current="page" @endif>{{ $label }}</a>
        @endif
    @endforeach
</nav>
