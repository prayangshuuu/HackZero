@extends('auth.layout')

@section('title', 'Reset password')
@section('form')
<div class="auth-intro">
    <h1 id="auth-title">Reset password</h1>
    <p class="auth-lede">Enter your email and we'll send you a link to get back into your account.</p>
</div>
@if (session('status'))
    <p class="auth-note" role="status">{{ session('status') }}</p>
@endif
<form method="post" action="{{ route('password.email') }}" class="auth-fields">
    @csrf
    @include('auth.field', [
        'id' => 'email', 'label' => 'Email address', 'type' => 'email', 'autocomplete' => 'username',
        'maxlength' => 254, 'placeholder' => 'you@unreleasedaudio.com', 'autofocus' => true,
    ])
    <button type="submit" class="auth-submit">Send Reset Link</button>
</form>
<p class="auth-switch">Remembered your password? <a href="{{ route('login') }}">Sign in</a></p>
@endsection
