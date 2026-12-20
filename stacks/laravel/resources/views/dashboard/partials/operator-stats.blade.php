@php
    $usersIcon = 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.87M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0zm4-3.87a4 4 0 0 1 0 7.75';
    $fileIcon = 'M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10zM13 3v7h7M8 14h8m-8 3h5';
    $taskIcon = 'M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2';
    $cards = [
        ['dashboard', 'Total accounts', $operator['users'], $usersIcon, 'primary', 'Registered', false],
        ['dashboard', 'Staff accounts', $operator['staff'], $usersIcon, 'neutral', 'Operators', false],
        ['workspace.index', 'Total projects', $operator['projects'], 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z', 'neutral', 'All workspaces', false],
        ['workspace.index', 'Private files', $operator['files'], $fileIcon, 'warning', 'All workspaces', false],
        ['toolkit.tasks', 'Open tasks', $operator['openTasks'], $taskIcon, 'primary', 'All workspaces', false],
        ['support.index', 'Support queue', $operator['openTickets'], $taskIcon, 'warning', 'View queue', true],
        ['audit_logs.index', 'Audit events', $operator['auditEvents'], $fileIcon, 'warning', 'View logs', true],
        ['toolkit.tasks', 'Completed tasks', $operator['completedTasks'], $taskIcon, 'neutral', 'All workspaces', false],
    ];
@endphp
<div class="operator-metrics">
    @foreach ($cards as [$route, $label, $value, $icon, $accent, $detail, $linked])
        @if (Route::has($route))
            <article class="operator-metric operator-metric-{{ $accent }}">
                <h2>
                    <span class="dashboard-icon" aria-hidden="true">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="{{ $icon }}"/></svg>
                    </span>
                    <span class="dashboard-label">{{ $label }}</span>
                </h2>
                <p class="dashboard-stat-value">{{ number_format($value) }}</p>
                <div class="dashboard-stat-footer">
                    @if ($linked)
                        <a href="{{ route($route) }}">{{ $detail }}</a>
                    @else
                        <span>{{ $detail }}</span>
                    @endif
                </div>
            </article>
        @endif
    @endforeach
</div>
