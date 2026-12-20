<section class="profile-card">
    <div class="profile-card-header">
        <div>
            <h2>Delete account</h2>
            <p>You won't be able to sign in again. Get a copy of your data first.</p>
        </div>
    </div>
    <div class="profile-card-body">
        <details @if($errors->userDeletion->isNotEmpty()) open @endif>
            <summary class="button profile-danger">Delete account</summary>
            <form method="post" action="{{ route('profile.destroy') }}" class="profile-confirm">
                @csrf
                @method('DELETE')
                <label for="delete-password">Type your current password to confirm.</label>
                <input id="delete-password" name="current_password" type="password" required autocomplete="current-password">
                @error('current_password', 'userDeletion') <p class="profile-error" role="alert">{{ $message }}</p> @enderror
                <button type="submit" class="profile-danger">Confirm deletion</button>
            </form>
        </details>
    </div>
</section>
