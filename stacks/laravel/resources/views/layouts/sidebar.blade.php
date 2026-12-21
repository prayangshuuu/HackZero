@php
    $sections = [
        'Overview' => [
            ['dashboard', 'Dashboard'],
            ['ai.index', 'AI RAG & provider'],
        ],
        'Support' => [
            ['support.index', 'Support tickets'],
            ['help.index', 'Help & FAQ'],
        ],
    ];

    if (auth()->user()->is_staff) {
        $sections['Administration'] = [
            ['operator', 'Admin dashboard'],
            ['users.index', 'Users', 'users.*'],
            ['help.manage.index', 'Help & FAQ Portal', 'help.manage.*'],
            ['settings.index', 'System settings'],
            ['branding.index', 'Branding'],
            ['audit_logs.index', 'Audit logs'],
        ];
    }

    $sections['Account'] = [
            ['referrals.index', 'Referral program', 'referrals.*'],
            ['billing.index', 'Billing & plans'],
    ];
@endphp

<a class="sidebar-brand" href="{{ route('home') }}" aria-label="{{ request()->attributes->get('platformBranding')?->name ?? 'HackZero' }} home">{{ request()->attributes->get('platformBranding')?->name ?? 'HZ' }}</a>
<nav class="sidebar-nav" aria-label="Dashboard">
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
