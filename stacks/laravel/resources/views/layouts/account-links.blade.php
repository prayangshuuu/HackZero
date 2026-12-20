@php
    $accountLinks = [
        ['profile.edit', 'Account settings', 'profile.edit', 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0z'],
        ['profile.security', 'Security settings', 'profile.security', 'M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11zM9 12l2 2 4-4'],
        ['api-tokens.index', 'API tokens', 'api-tokens.*', 'M15.5 3a5.5 5.5 0 0 0-4.9 8l-7.6 7.5V22h4v-3h3v-3l2.7-2.7a5.5 5.5 0 1 0 2.8-10.3zM17 7h.01'],
        ['webhooks.index', 'Webhooks', 'webhooks.*', 'M12 4v4m-6 9h12M4 15l5-7m11 7-5-7M14 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0zM7 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0zm14 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0z'],
    ];
@endphp
@foreach ($accountLinks as [$accountRoute, $accountLabel, $accountPattern, $accountIcon])
    @if (Route::has($accountRoute))
        <a href="{{ route($accountRoute) }}" @if (request()->routeIs($accountPattern)) aria-current="page" @endif>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="{{ $accountIcon }}"/></svg>
            {{ $accountLabel }}
        </a>
    @endif
@endforeach
