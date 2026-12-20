<div class="dashboard-stats">
    @if (Route::has('workspace.index'))
        @include('dashboard.partials.stat', [
            'label' => 'Projects', 'value' => $member['projects'], 'detail' => 'Your workspace projects',
            'route' => 'workspace.index', 'action' => 'View projects', 'icon' => 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
        ])
    @endif
    @if (Route::has('toolkit.tasks'))
        @include('dashboard.partials.stat', [
            'label' => 'Tasks', 'value' => $member['tasks'], 'detail' => 'Your workspace tasks',
            'route' => 'toolkit.tasks', 'action' => 'View tasks', 'icon' => 'M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2M9 13l2 2 4-4',
        ])
    @endif
    @if (Route::has('support.index'))
        @include('dashboard.partials.stat', [
            'label' => 'Support tickets', 'value' => $member['openTickets'], 'detail' => 'Your open tickets',
            'route' => 'support.index', 'action' => 'View tickets', 'icon' => 'M18.36 5.64l-3.53 3.53m-5.66 5.66-3.53 3.53m0-12.72 3.53 3.53m5.66 5.66 3.53 3.53M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zm-5 0a4 4 0 1 1-8 0 4 4 0 0 1 8 0z',
        ])
    @endif
</div>
