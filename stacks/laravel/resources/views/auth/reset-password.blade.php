@extends('auth.layout')

@section('title', 'Set new password')
@section('form')
<div class="auth-intro">
    <h1 id="auth-title">Set new password</h1>
    <p class="auth-lede">Create a strong password to secure your account.</p>
</div>
<form method="post" action="{{ route('password.store') }}" class="auth-fields">
    @csrf
    <input type="hidden" name="token" value="{{ $token }}">
    @include('auth.field', [
        'id' => 'email', 'label' => 'Email address', 'type' => 'email', 'autocomplete' => 'username',
        'value' => request()->query('email'), 'maxlength' => 254, 'placeholder' => 'you@unreleasedaudio.com', 'autofocus' => true,
    ])
    @include('auth.field', [
        'id' => 'password', 'label' => 'New password', 'type' => 'password', 'autocomplete' => 'new-password',
        'minlength' => 12, 'placeholder' => '••••••••',
    ])
    @include('auth.field', [
        'id' => 'password_confirmation', 'label' => 'Confirm new password', 'type' => 'password',
        'autocomplete' => 'new-password', 'minlength' => 12, 'placeholder' => '••••••••',
    ])
    <button type="submit" class="auth-submit">Update Password</button>
</form>
@endsection
