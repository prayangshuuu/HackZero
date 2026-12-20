@php
    $describedBy = trim((isset($description) ? $id.'-description ' : '').($errors->has($id) ? $id.'-error' : ''));
@endphp
<div class="auth-field">
    <label for="{{ $id }}">{{ $label }}</label>
    <div class="{{ $type === 'password' ? 'auth-password' : '' }}">
        <input id="{{ $id }}" name="{{ $id }}" type="{{ $type }}" autocomplete="{{ $autocomplete }}" required
            @if ($type !== 'password') value="{{ old($id) }}" @endif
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
            </button>
        @endif
    </div>
    @if (isset($description))
        <p id="{{ $id }}-description" class="auth-small">{{ $description }}</p>
    @endif
    @error($id)
        <p id="{{ $id }}-error" class="auth-error" role="alert">{{ $message }}</p>
    @enderror
</div>
