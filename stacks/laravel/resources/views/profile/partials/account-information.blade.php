<form method="post" action="{{ route('profile.update') }}" class="profile-card">
    @csrf
    @method('PATCH')
    <div class="profile-card-header"><div><h2>About you</h2></div></div>
    <div class="profile-card-body profile-form-grid">
        <div>
            <label for="profile-name">Name</label>
            <input id="profile-name" name="name" value="{{ old('name', $user->name) }}" maxlength="120" required autocomplete="name">
            @error('name', 'profileUpdate') <p class="profile-error" role="alert">{{ $message }}</p> @enderror
        </div>
        @unless ($user->is_demo)
            <div>
                <label for="profile-email">Email</label>
                <input id="profile-email" name="email" type="email" value="{{ old('email', $user->email) }}" data-current-email="{{ $user->email }}" maxlength="254" required autocomplete="username" aria-describedby="email-hint">
                <p id="email-hint" class="profile-hint">You sign in with this one.</p>
                @error('email', 'profileUpdate') <p class="profile-error" role="alert">{{ $message }}</p> @enderror
            </div>
            <div class="profile-full" data-profile-email-confirm>
                <label for="profile-current-password">Current password</label>
                <input id="profile-current-password" name="current_password" type="password" autocomplete="current-password" aria-describedby="profile-password-hint">
                <p id="profile-password-hint" class="profile-hint">Required when changing your email.</p>
                @error('current_password', 'profileUpdate') <p class="profile-error" role="alert">{{ $message }}</p> @enderror
            </div>
        @endunless
    </div>
    <div class="profile-card-footer"><button type="submit">Save</button></div>
</form>
