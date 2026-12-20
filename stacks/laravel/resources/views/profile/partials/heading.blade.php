<section class="profile-heading" aria-labelledby="page-title">
    <div class="profile-heading-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2">
            @if ($icon === 'shield')
                <path d="M12 22s7-3.5 7-10V5l-7-3-7 3v7c0 6.5 7 10 7 10Z"/>
                <path d="m9 12 2 2 4-4"/>
            @elseif ($icon === 'developers')
                <path d="m9 6-6 6 6 6m6-12 6 6-6 6"/>
            @else
                <circle cx="12" cy="7" r="4"/>
                <path d="M4 22v-2a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v2"/>
            @endif
        </svg>
    </div>
    <div class="profile-heading-copy">
        <p class="profile-heading-label">{{ $label ?? 'Account' }}</p>
        <h1 id="page-title">{{ $heading }}</h1>
        <p>{{ $description }}</p>
        @isset ($docsUrl)
            <a class="button outline profile-heading-docs" href="{{ $docsUrl }}">
                <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="M6 3h12v18H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm-2 14h14"/></svg>
                API docs
            </a>
        @endisset
    </div>
</section>
