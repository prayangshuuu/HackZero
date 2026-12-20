<form id="password-form" method="post" action="{{ route('profile.password.update') }}" class="profile-card">
    @csrf
    @method('PUT')
    <div class="profile-card-header">
        <div>
            <h2>Password</h2>
            <p>Use one you don't use anywhere else.</p>
        </div>
    </div>
    <div class="profile-card-body profile-form-grid profile-form-grid-three">
        @foreach ([
            ['current_password', 'Current password', 'current-password'],
            ['password', 'New password', 'new-password'],
            ['password_confirmation', 'New password again', 'new-password'],
        ] as [$name, $label, $autocomplete])
            <div>
                <label for="update-{{ $name }}">{{ $label }}</label>
                <div class="profile-password-field">
                    <input id="update-{{ $name }}" name="{{ $name }}" type="password" required autocomplete="{{ $autocomplete }}"
                        @if ($autocomplete === 'new-password') minlength="12" @endif
                        @if ($name === 'password') aria-describedby="new-password-hint" @endif>
                    <button type="button" hidden data-password-toggle aria-label="Show password" aria-controls="update-{{ $name }}" aria-pressed="false">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                            <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/>
                            <circle cx="12" cy="12" r="3"/>
                        </svg>
                    </button>
                </div>
                @if ($name === 'password') <p id="new-password-hint" class="profile-hint">Use at least 12 characters.</p> @endif
                @error($name, 'updatePassword') <p class="profile-error" role="alert">{{ $message }}</p> @enderror
            </div>
        @endforeach
    </div>
    <div class="profile-card-footer"><button type="submit">Change password</button></div>
</form>
