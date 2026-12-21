@extends('auth.layout', ['figure' => 'login'])

@section('title', 'Sign in')
@section('form')
<div class="auth-intro">
    <p class="auth-label">Your account</p>
    <h1 id="auth-title">Sign in</h1>
    <p class="auth-lede">Use the email you signed up with.</p>
</div>
@if (session('status'))
    <p class="auth-note" role="status">{{ session('status') }}</p>
@endif
<form method="post" action="{{ route('login.store') }}" class="auth-fields" data-auth-busy="Signing in">
    @csrf
    @include('auth.field', [
        'id' => 'email', 'label' => 'Email', 'type' => 'email', 'autocomplete' => 'username',
        'maxlength' => 254, 'placeholder' => 'you@hackzero.dev', 'autofocus' => true,
    ])
    @include('auth.field', [
        'id' => 'password', 'label' => 'Password', 'type' => 'password', 'autocomplete' => 'current-password', 'forgot' => true,
    ])
    <label class="auth-remember" for="remember">
        <input id="remember" type="checkbox" name="remember" value="1" @checked(old('remember'))>
        <span>Keep me signed in for 30 days</span>
    </label>
    <button type="submit" class="auth-submit"><span>Sign in</span></button>
</form>
@if (Route::has('login.code'))
    @include('email-sign-in.button')
@endif
@include('passkeys.login')
@if (Route::has('register'))
    <p class="auth-switch">New here? <a href="{{ route('register') }}">Create a free account</a></p>
@endif

@if (config('hackzero.demo'))
    <div class="auth-demo">
        <h2 class="auth-label">Demo accounts</h2>
        <p class="auth-small">Pick one to sign in instantly.</p>
        <div class="auth-demo-choices">
            @foreach (['member' => 'Demo Member', 'admin' => 'Demo Admin'] as $role => $label)
                <form method="post" action="{{ route('demo') }}">
                    @csrf
                    <input type="hidden" name="role" value="{{ $role }}">
                    <button type="submit">
                        <span>{{ $label }}</span>
                        <span aria-hidden="true">→</span>
                    </button>
                </form>
            @endforeach
        </div>
    </div>
@endif
@endsection
