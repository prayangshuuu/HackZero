<section class="dashboard-hero">
    <div class="dashboard-hero-art" aria-hidden="true"></div>
    <div class="dashboard-hero-tile" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/>
            <rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>
        </svg>
    </div>
    <div class="dashboard-hero-content">
        <p class="dashboard-label">{{ $eyebrow }}</p>
        <h1>{{ $heading }}@isset($name) <span>{{ $name }}</span>@endisset</h1>
        <p>{{ $description }}</p>
        @if ($links)
            <div class="dashboard-hero-actions">
                @foreach ($links as $link)
                    <a class="button{{ $loop->first ? '' : ' outline' }}" href="{{ route($link['route']) }}">{{ $link['label'] }}</a>
                @endforeach
            </div>
        @endif
    </div>
</section>
