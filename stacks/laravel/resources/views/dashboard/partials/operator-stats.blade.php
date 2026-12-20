<div class="dashboard-stats">
    @include('dashboard.partials.stat', [
        'label' => 'Accounts', 'value' => $operator['users'], 'detail' => 'Registered accounts',
        'route' => null, 'action' => null, 'icon' => 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.87M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0zm4-3.87a4 4 0 0 1 0 7.75',
    ])
    @if (Route::has('support.index'))
        @include('dashboard.partials.stat', [
            'label' => 'Support queue', 'value' => $operator['openTickets'], 'detail' => 'Open and in-progress tickets',
            'route' => 'support.index', 'action' => 'View queue', 'icon' => 'M18.36 5.64l-3.53 3.53m-5.66 5.66-3.53 3.53m0-12.72 3.53 3.53m5.66 5.66 3.53 3.53M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zm-5 0a4 4 0 1 1-8 0 4 4 0 0 1 8 0z',
        ])
    @endif
    @if (Route::has('audit_logs.index'))
        @include('dashboard.partials.stat', [
            'label' => 'Audit events', 'value' => $operator['auditEvents'], 'detail' => 'Recorded platform changes',
            'route' => 'audit_logs.index', 'action' => 'View logs', 'icon' => 'M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10zM13 3v7h7M8 14h8m-8 3h5',
        ])
    @endif
</div>
