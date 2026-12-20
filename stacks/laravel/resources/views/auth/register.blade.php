@extends('auth.layout')

@section('title', 'Create your account')
@section('form')
<div class="auth-intro">
    <p class="auth-label">New account</p>
    <h1 id="auth-title">Create your account</h1>
    <p class="auth-lede">Takes about a minute.</p>
</div>
<form method="post" action="{{ route('register.store') }}" class="auth-fields">
    @csrf
    @include('auth.field', [
        'id' => 'name', 'label' => 'Your name', 'type' => 'text', 'autocomplete' => 'name',
        'maxlength' => 120, 'placeholder' => 'Jess Moreno', 'autofocus' => true,
    ])
    @include('auth.field', [
        'id' => 'email', 'label' => 'Email', 'type' => 'email', 'autocomplete' => 'username',
        'maxlength' => 254, 'placeholder' => 'you@example.com',
    ])
    @include('auth.field', [
        'id' => 'password', 'label' => 'Password', 'type' => 'password', 'autocomplete' => 'new-password',
        'description' => 'Use at least 12 characters.', 'minlength' => 12,
    ])
    @include('auth.field', [
        'id' => 'password_confirmation', 'label' => 'Type it again', 'type' => 'password',
        'autocomplete' => 'new-password', 'minlength' => 12,
    ])
    <button type="submit" class="auth-submit">Create account</button>
</form>
<p class="auth-switch">Already have an account? <a href="{{ route('login') }}">Sign in</a></p>
@endsection
