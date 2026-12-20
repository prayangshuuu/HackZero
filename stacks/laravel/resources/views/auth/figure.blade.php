<figure class="auth-figure {{ $registering ? 'auth-figure-register' : '' }}">
    <svg class="auth-arc" viewBox="28 8 344 394" fill="none" aria-hidden="true">
        <path pathLength="1" d="M60 40 V230 A140 140 0 0 0 340 230 V40" stroke="currentColor" stroke-width="64" stroke-linecap="round"/>
    </svg>
    <figcaption>
        <p class="auth-label">{{ $registering ? 'Start free' : 'Welcome back' }}</p>
        @php
            $headline = $registering ? 'Put your first track out.' : 'Pick up where you left off.';
        @endphp
        <p class="auth-heading" aria-label="{{ $headline }}">
            @foreach (explode(' ', $headline) as $index => $word)
                <span style="--word: {{ $index }}" aria-hidden="true">{{ $word }}</span>{{ ' ' }}
            @endforeach
        </p>
        <p class="auth-lede">{{ $registering ? 'Upload once, split it fairly, get paid. No card needed.' : 'Your releases, splits and payouts are right where you left them.' }}</p>
    </figcaption>
    @if ($registering)
        <div class="auth-profile" aria-hidden="true">
            <div class="auth-profile-name">
                <span class="auth-avatar">
                    <img data-profile-mark src="{{ asset('auth/mark-jet.svg') }}" width="32" height="32" alt="">
                    <span data-profile-initial hidden></span>
                </span>
                <div>
                    <span class="auth-label">Artist</span>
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
                    <strong>Your first release</strong>
                    <span class="auth-small">Goes here. Demo or finished, both count.</span>
                </span>
            </div>
            <div class="auth-profile-stats">
                @foreach (['Stores' => '150+', 'Masters' => 'Yours', 'To start' => 'Free'] as $label => $value)
                    <div><strong>{{ $value }}</strong><span>{{ $label }}</span></div>
                @endforeach
            </div>
        </div>
    @else
        <div class="auth-tiles" aria-hidden="true">
            <ul>
                @foreach (['spotify', 'itunes', 'youtube', 'tiktokMusic', 'amazonMusic', 'deezer', 'tidal', 'soundcloud', 'instagram'] as $store)
                    @php
                        [$width, $height] = getimagesize(public_path("auth/logo-{$store}-label.png"));
                        $ratio = max(0.5, $width / $height);
                        $logoHeight = min(26, max(14, sqrt(2000 / $ratio)), 96 / $ratio);
                    @endphp
                    <li><img src="{{ asset("auth/logo-{$store}-label.png") }}" alt="" style="height: {{ round($logoHeight, 1) }}px"></li>
                @endforeach
            </ul>
            <p>Live on these and 150+ more</p>
        </div>
    @endif
</figure>
