<figure class="auth-figure {{ $registering ? 'auth-figure-register' : '' }}">
    <svg class="auth-arc" viewBox="28 8 344 394" fill="none" aria-hidden="true">
        <path pathLength="1" d="M60 40 V230 A140 140 0 0 0 340 230 V40" stroke="currentColor" stroke-width="64" stroke-linecap="round"/>
    </svg>
    <figcaption>
        <p class="auth-label">{{ $registering ? 'Start free' : 'HackZero' }}</p>
        @php
            $headline = $registering ? 'Set up your account in minutes.' : 'Ship any MVP from one modular boilerplate.';
        @endphp
        <p class="auth-heading" aria-label="{{ $headline }}">
            @foreach (explode(' ', $headline) as $index => $word)
                <span style="--word: {{ $index }}" aria-hidden="true">{{ $word }}</span>{{ ' ' }}
            @endforeach
        </p>
        <p class="auth-lede">{{ $registering ? 'Pick your stack, install only the kits you need, and deploy anywhere.' : 'Install account settings, admin tools and support as your app needs them.' }}</p>
    </figcaption>
    @if ($registering)
        <div class="auth-profile" aria-hidden="true">
            <div class="auth-profile-name">
                <span class="auth-avatar">
                    <img data-profile-mark src="{{ asset('auth/mark-jet.svg') }}" width="32" height="32" alt="">
                    <span data-profile-initial hidden></span>
                </span>
                <div>
                    <span class="auth-label">Builder</span>
                    <strong data-profile-name>Your name here</strong>
                    <span class="auth-small">Joined today</span>
                </div>
            </div>
            <div class="auth-profile-project">
                <span class="auth-project-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4m5-7 4-5 4 5m-4-5v12" stroke-linecap="round" stroke-linejoin="round"/>
                    </svg>
                </span>
                <span>
                    <strong>Your HackZero account</strong>
                    <span class="auth-small">Manage your profile and security settings.</span>
                </span>
            </div>
            <div class="auth-profile-stats">
                @foreach (['Stacks' => '4', 'API' => '/api/v1', 'To start' => 'Free'] as $label => $value)
                    <div><strong>{{ $value }}</strong><span>{{ $label }}</span></div>
                @endforeach
            </div>
        </div>
    @else
        <div class="auth-tiles" aria-hidden="true">
            <ul>
                @foreach ([
                    ['TypeScript', 'Next.js'],
                    ['Python', 'Django'],
                    ['PHP', 'Laravel'],
                    ['Mobile', 'Flutter'],
                    ['REST API', '/api/v1'],
                    ['CLI Kits', 'Modular'],
                ] as [$title, $subtitle])
                    <li>
                        <strong>{{ $title }}</strong>
                        <span>{{ $subtitle }}</span>
                    </li>
                @endforeach
            </ul>
            <p>Free-tier-first · Server-verified sessions</p>
        </div>
    @endif
</figure>
