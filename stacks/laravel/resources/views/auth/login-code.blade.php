@extends('auth.layout', ['figure' => 'login'])

@section('title', $email ? 'Check your email' : 'Sign in with a code')
@section('form')
<div class="auth-intro">
    <p class="auth-label">Your account</p>
    <h1 id="auth-title">{{ $email ? 'Check your email' : 'Sign in with a code' }}</h1>
    @if ($email)
        <p class="auth-lede">If <strong>{{ $email }}</strong> has an account with a verified email address, a 6-digit code is on its way.</p>
    @else
        <p class="auth-lede">Enter the email you signed up with.</p>
    @endif
</div>
@if (session('status'))
    <p class="auth-note" role="status">{{ session('status') }}</p>
@endif
@if ($email)
    <form method="post" action="{{ route('login.code.verify') }}" class="auth-fields" data-auth-busy="Signing in">
        @csrf
        @include('auth.field', [
            'id' => 'code', 'label' => 'Code', 'type' => 'text', 'autocomplete' => 'one-time-code',
            'inputmode' => 'numeric', 'maxlength' => 6, 'placeholder' => '123456', 'autofocus' => true,
            'description' => 'It works once, for 10 minutes, in this browser.',
        ])
        <button type="submit" class="auth-submit">Sign in</button>
    </form>
    <div class="auth-code-actions">
        <p>Nothing yet? Check your spam folder first.</p>
        @error('email') <p class="auth-error" role="alert">{{ $message }}</p> @enderror
        <div>
            <form method="post" action="{{ route('login.code.send') }}" data-auth-busy="Sending your code">
                @csrf
                <input type="hidden" name="email" value="{{ $email }}">
                <input type="hidden" name="remember" value="{{ (int) $remember }}">
                <button type="submit" class="auth-secondary">Send a new code</button>
            </form>
            <a href="{{ route('login') }}">Use a password or another email</a>
        </div>
    </div>
@else
    <form method="post" action="{{ route('login.code.send') }}" class="auth-fields" data-auth-busy="Sending your code">
        @csrf
        @include('auth.field', [
            'id' => 'email', 'label' => 'Email', 'type' => 'email', 'autocomplete' => 'username',
            'maxlength' => 254, 'placeholder' => 'you@unreleasedaudio.com', 'autofocus' => true,
        ])
        <button type="submit" class="auth-submit">Email me a code</button>
    </form>
    <p class="auth-switch"><a href="{{ route('login') }}">Use a password</a></p>
@endif
@endsection
