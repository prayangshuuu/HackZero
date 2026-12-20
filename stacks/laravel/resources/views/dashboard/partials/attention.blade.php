@php
    $attention = array_filter([
        Route::has('toolkit.tasks') && $member['tasks'] > $member['completedTasks']
            ? ['toolkit.tasks', 'Unfinished tasks', 'Pick up where you left off.', 'Open tasks'] : null,
        Route::has('support.index') && $member['openTickets'] > 0
            ? ['support.index', 'Open support tickets', 'Check the latest replies from support.', 'View tickets'] : null,
    ]);
@endphp
@if ($attention)
    <section class="workspace-card">
        <h2>Needs you</h2>
        <ul class="workspace-dashboard-list">
            @foreach ($attention as [$route, $title, $description, $action])
                <li>
                    <a href="{{ route($route) }}">
                        <span><strong>{{ $title }}</strong><small>{{ $description }}</small></span>
                        <span class="workspace-row-action" aria-hidden="true">{{ $action }}</span>
                    </a>
                </li>
            @endforeach
        </ul>
    </section>
@endif
