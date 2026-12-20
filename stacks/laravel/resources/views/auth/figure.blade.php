<figure class="auth-figure {{ $registering ? 'auth-figure-register' : '' }}">
    <svg class="auth-arc" viewBox="28 8 344 394" fill="none" aria-hidden="true">
        <path d="M60 40 V230 A140 140 0 0 0 340 230 V40" stroke="currentColor" stroke-width="64" stroke-linecap="round"/>
    </svg>
    <figcaption>
        <p class="auth-label">{{ $registering ? 'Start free' : 'Welcome back' }}</p>
        <p class="auth-heading">{{ $registering ? 'Build your first project.' : 'Pick up where you left off.' }}</p>
        <p class="auth-lede">{{ $registering ? 'Create a member account and start building with HackZero.' : 'Sign in to return to your HackZero workspace.' }}</p>
    </figcaption>
    @if ($registering)
        <div class="auth-profile" aria-hidden="true">
            <div class="auth-profile-name">
                <span class="auth-avatar" data-profile-initial>H</span>
                <div>
                    <span class="auth-label">Member</span>
                    <strong data-profile-name>Your name here</strong>
                    <span class="auth-small">Joined today</span>
                </div>
            </div>
            <div class="auth-profile-project">
                <span class="auth-project-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M12 5v14M5 12h14" stroke-linecap="round"/>
                    </svg>
                </span>
                <span>
                    <strong>Your first project</strong>
                    <span class="auth-small">Start in your member workspace.</span>
                </span>
            </div>
        </div>
    @else
        <div class="auth-tiles">
            <ul aria-label="HackZero editions">
                @foreach (['Laravel', 'Next.js', 'Django', 'Flutter'] as $edition)
                    <li>{{ $edition }}</li>
                @endforeach
            </ul>
            <p>HackZero editions</p>
        </div>
    @endif
</figure>
