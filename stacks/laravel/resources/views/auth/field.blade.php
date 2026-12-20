@php
    $describedBy = trim((isset($description) ? $id.'-description ' : '').($errors->has($id) ? $id.'-error' : ''));
@endphp
<div class="auth-field">
    <div class="auth-field-label">
        <label for="{{ $id }}">{{ $label }}</label>
        @if ($forgot ?? false)
            <a href="{{ route('password.request') }}">Forgot it?</a>
        @endif
    </div>
    <div class="{{ $type === 'password' ? 'auth-password' : '' }}">
        <input id="{{ $id }}" name="{{ $id }}" type="{{ $type }}" autocomplete="{{ $autocomplete }}" required
            @if ($type !== 'password') value="{{ old($id, $value ?? null) }}" @endif
            @if (isset($inputmode)) inputmode="{{ $inputmode }}" @endif
            @if ($meter ?? false) data-auth-strength @endif
            @if ($match ?? false) data-auth-match="{{ $match }}" @endif
            @if (isset($placeholder)) placeholder="{{ $placeholder }}" @endif
            @if (isset($maxlength)) maxlength="{{ $maxlength }}" @endif
            @if (isset($minlength)) minlength="{{ $minlength }}" @endif
            @if ($autofocus ?? false) autofocus @endif
            @if ($errors->has($id)) aria-invalid="true" @endif
            @if ($describedBy !== '') aria-describedby="{{ $describedBy }}" @endif
        >
        @if ($type === 'password')
            <button type="button" hidden data-password-toggle aria-label="Show password" aria-controls="{{ $id }}" aria-pressed="false">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/>
                    <circle cx="12" cy="12" r="3"/>
                </svg>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                    <path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-2.444 2.49M14.084 14.158a3 3 0 0 1-4.242-4.242M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143M2 2l20 20"/>
                </svg>
            </button>
        @endif
    </div>
    @if ($meter ?? false)
        <div class="auth-strength" aria-hidden="true"><span></span><span></span><span></span><span></span></div>
    @endif
    @if (isset($description))
        <p id="{{ $id }}-description" class="auth-small" @if($meter ?? false) aria-live="polite" @endif>{{ $description }}</p>
    @endif
    @if ($match ?? false)
        <p class="auth-small auth-match" aria-live="polite" data-match-status></p>
    @endif
    @error($id)
        <p id="{{ $id }}-error" class="auth-error" role="alert">{{ $message }}</p>
    @enderror
</div>
