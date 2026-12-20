<a class="dashboard-action" href="{{ route($action['route']) }}">
    <span class="dashboard-action-top">
        <span class="dashboard-action-tag">{{ $action['tag'] }}</span>
        <span class="dashboard-action-arrow" aria-hidden="true">→</span>
    </span>
    <strong>{{ $action['title'] }}</strong>
    <span class="dashboard-action-description">{{ $action['description'] }}</span>
</a>
