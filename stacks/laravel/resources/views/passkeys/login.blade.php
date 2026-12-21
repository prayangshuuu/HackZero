<form method="post" action="{{ route('login.passkey.store') }}" data-passkey-form data-options="{{ route('login.passkey.options') }}" hidden>
    @csrf
    <button type="submit" class="auth-secondary">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15.5 3a5.5 5.5 0 0 0-4.9 8l-7.6 7.5V22h4v-3h3v-3l2.7-2.7a5.5 5.5 0 1 0 2.8-10.3zM17 7h.01"/></svg>
        Sign in with a passkey
    </button>
    <p data-passkey-status role="status"></p>
</form>
<script src="{{ asset('passkeys.js') }}" defer></script>
