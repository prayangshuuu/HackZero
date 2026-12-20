@php
    $cards = [
        ['workspace.index', 'Projects', $member['projects']],
        ['workspace.index', 'Private files', $member['files']],
        ['toolkit.tasks', 'Open tasks', $member['tasks'] - $member['completedTasks']],
        ['toolkit.tasks', 'Done tasks', $member['completedTasks']],
        ['support.index', 'Open tickets', $member['openTickets']],
    ];
    $cards = array_filter($cards, fn ($card) => Route::has($card[0]));
@endphp
@if ($cards)
    <div class="member-metrics" aria-label="Workspace totals">
        @foreach ($cards as [$route, $label, $value])
            <a class="member-metric" href="{{ route($route) }}">
                <span class="dashboard-label">{{ $label }}</span>
                <strong>{{ number_format($value) }}</strong>
            </a>
        @endforeach
    </div>
@endif
