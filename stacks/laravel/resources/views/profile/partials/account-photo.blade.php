<section class="profile-card">
    <div class="profile-card-header">
        <div>
            <h2>Photo</h2>
            <p>Shown next to your name in account settings.</p>
        </div>
    </div>
    <div class="profile-card-body">
        <form action="{{ route('profile.photo.update') }}" method="post" enctype="multipart/form-data" class="profile-upload" data-profile-photo-form>
            @csrf
            @method('PATCH')
            @if ($hasPhoto)
                <img src="{{ route('profile.photo.show') }}" class="profile-avatar" alt="Your photo" width="80" height="80">
            @else
                <span class="profile-avatar" aria-hidden="true">{{ Str::upper(Str::substr($user->name, 0, 1)) }}</span>
            @endif
            <label for="photo"><span>{{ $hasPhoto ? 'Pick another photo' : 'Pick a photo' }}</span><span class="profile-drop-copy"> or drop it here</span></label>
            <p id="photo-hint" class="profile-hint">JPG, PNG or WebP. Up to 2 MB.</p>
            <input id="photo" name="photo" type="file" accept="image/jpeg,image/png,image/webp" required aria-describedby="photo-hint">
            @error('photo', 'photoUpdate') <p class="profile-error" role="alert">{{ $message }}</p> @enderror
            <button type="submit" class="outline">Save photo</button>
        </form>

        @if ($hasPhoto)
            <form action="{{ route('profile.photo.destroy') }}" method="post" class="profile-remove">
                @csrf
                @method('DELETE')
                <button type="submit" class="outline">Remove photo</button>
            </form>
        @endif
    </div>
</section>
