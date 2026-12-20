@php
    $sections = [
        'Workspace' => [
            ['dashboard', 'Dashboard'],
            ['dashboards.index', 'Role dashboards'],
            ['workspace.index', 'Projects and files', 'workspace.*'],
            ['toolkit.index', 'Workspace tools', 'toolkit.*'],
            ['ai.index', 'AI RAG & provider'],
        ],
        'Account' => [
            ['support.index', 'Support tickets'],
            ['billing.index', 'Billing & plans'],
        ],
    ];

    if (auth()->user()->is_staff) {
        $sections['Administration'] = [
            ['operator', 'Operator dashboard'],
            ['settings.index', 'System settings'],
            ['audit_logs.index', 'Audit logs'],
        ];
    }
@endphp

<a class="brand sidebar-brand" href="{{ route('home') }}">HackZero</a>
<nav class="sidebar-nav" aria-label="Workspace">
    @foreach ($sections as $label => $items)
        @php($links = array_filter($items, fn ($item) => Route::has($item[0])))
        @if ($links)
            <section class="sidebar-section" aria-label="{{ $label }}">
                @unless ($loop->first)
                    <p class="sidebar-label">{{ $label }}</p>
                @endunless
                @foreach ($links as $link)
                    @php([$name, $title] = $link)
                    <a href="{{ route($name) }}" @if (request()->routeIs($link[2] ?? $name)) aria-current="{{ request()->routeIs($name) ? 'page' : 'location' }}" @endif>{{ $title }}</a>
                @endforeach
            </section>
        @endif
    @endforeach
</nav>
