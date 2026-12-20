<a class="dashboard-shortcut" href="{{ route($shortcut['route']) }}">
    <span class="dashboard-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
            <path d="{{ $shortcut['icon'] }}"/>
        </svg>
    </span>
    <span>
        <strong>{{ $shortcut['title'] }}</strong>
        <span class="dashboard-action-description">{{ $shortcut['description'] }}</span>
    </span>
    <span class="dashboard-shortcut-arrow" aria-hidden="true">›</span>
</a>
