@php
    $sections = [
        'Workspace' => [
            ['dashboard', 'Dashboard'],
            ['dashboards.index', 'Role dashboards'],
            ['workspace.index', 'Projects and files', 'workspace.*'],
            ['toolkit.index', 'Workspace tools', 'toolkit.*'],
            ['ai.index', 'AI RAG & provider'],
        ],
        'Support' => [
            ['support.index', 'Support tickets'],
        ],
    ];

    if (auth()->user()->is_staff) {
        $sections['Administration'] = [
            ['operator', 'Operator dashboard'],
            ['settings.index', 'System settings'],
            ['audit_logs.index', 'Audit logs'],
        ];
    }

    $sections['Account'] = [
            ['billing.index', 'Billing & plans'],
    ];
@endphp

<a class="sidebar-brand" href="{{ route('home') }}" aria-label="HackZero home">HZ</a>
<nav class="sidebar-nav" aria-label="Workspace">
    @foreach ($sections as $label => $items)
        @php($links = array_filter($items, fn ($item) => Route::has($item[0])))
        @if ($links || $label === 'Account')
            @if ($loop->first)
                <div class="sidebar-section">
                    @include('layouts.sidebar-links')
                </div>
            @else
                <details class="sidebar-section" @if (collect($links)->contains(fn ($link) => request()->routeIs($link[2] ?? $link[0])) || ($label === 'Account' && request()->routeIs('profile.*', 'api-tokens.*', 'webhooks.*'))) open @endif>
                    <summary class="sidebar-label">{{ $label }}</summary>
                    <div class="sidebar-sublinks">
                        @if ($label === 'Account')
                            @include('layouts.account-links')
                        @endif
                        @include('layouts.sidebar-links')
                    </div>
                </details>
            @endif
        @endif
    @endforeach
</nav>
