@foreach ($links as $link)
    @php([$name, $title] = $link)
    <a href="{{ route($name) }}" @if (request()->routeIs($link[2] ?? $name)) aria-current="{{ request()->routeIs($name) ? 'page' : 'location' }}" @endif>
        @if ($name === 'dashboard')
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 12 9-9 9 9m-3-3v12H6V9m4 12v-6h4v6"/></svg>
        @endif
        {{ $title }}
    </a>
@endforeach
