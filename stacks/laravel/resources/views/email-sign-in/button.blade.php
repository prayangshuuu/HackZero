<div class="auth-divider">or skip the password</div>
<form method="post" action="{{ route('login.code.send') }}" data-send-code data-auth-busy="Sending your code">
    @csrf
    <input type="hidden" name="email">
    <input type="hidden" name="remember" value="0">
    <button type="submit" class="auth-secondary">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.9 1.9 0 0 1-2.06 0L2 7"/></svg>
        <span>Email me a code</span>
    </button>
</form>
<noscript><p class="auth-small"><a href="{{ route('login.code') }}">Sign in with a code</a></p></noscript>
