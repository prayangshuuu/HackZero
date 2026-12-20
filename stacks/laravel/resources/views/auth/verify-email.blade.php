@extends('auth.layout')

@section('title', 'Verify your email')
@section('form')
<div class="auth-intro">
    <h1 id="auth-title">Verify your email</h1>
    <p class="auth-lede">Before getting started, please verify your email address by clicking the link in your verification email.</p>
</div>
@if (session('status'))
    <p class="auth-note" role="status">{{ session('status') }}</p>
@endif
<form method="post" action="{{ route('verification.send') }}" class="auth-fields">
    @csrf
    <button type="submit" class="auth-submit">Resend Verification Email</button>
</form>
<form method="post" action="{{ route('logout') }}">
    @csrf
    <button type="submit" class="auth-link-button">Log out</button>
</form>
@endsection
