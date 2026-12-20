<article class="dashboard-stat">
    <h2>
        <span class="dashboard-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
                <path d="{{ $icon }}"/>
            </svg>
        </span>
        <span class="dashboard-label">{{ $label }}</span>
    </h2>
    <p class="dashboard-stat-value">{{ is_int($value) ? number_format($value) : $value }}</p>
    <div class="dashboard-stat-footer">
        <span>{{ $detail }}</span>
        @if ($route)
            <a href="{{ route($route) }}">{{ $action }} <span aria-hidden="true">›</span></a>
        @endif
    </div>
</article>
