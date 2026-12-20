@extends('auth.layout', ['figure' => 'register'])

@section('title', 'Create your account')
@section('form')
<div class="auth-intro">
    <p class="auth-label">New account</p>
    <h1 id="auth-title">Create your account</h1>
    <p class="auth-lede">Takes about a minute.</p>
</div>
<form method="post" action="{{ route('register.store') }}" class="auth-fields" data-auth-busy="Setting you up">
    @csrf
    @include('auth.field', [
        'id' => 'name', 'label' => 'Your name', 'type' => 'text', 'autocomplete' => 'name',
        'maxlength' => 120, 'placeholder' => 'Jess Moreno', 'autofocus' => true,
    ])
    @include('auth.field', [
        'id' => 'email', 'label' => 'Email', 'type' => 'email', 'autocomplete' => 'username',
        'maxlength' => 254, 'placeholder' => 'you@unreleasedaudio.com',
    ])
    @include('auth.field', [
        'id' => 'password', 'label' => 'Password', 'type' => 'password', 'autocomplete' => 'new-password',
        'description' => 'At least 12 characters.', 'minlength' => 12, 'meter' => true,
    ])
    @include('auth.field', [
        'id' => 'password_confirmation', 'label' => 'Type it again', 'type' => 'password',
        'autocomplete' => 'new-password', 'minlength' => 12, 'match' => 'password',
    ])
    <div>
        <label class="auth-remember auth-terms" for="terms">
            <input type="checkbox" id="terms" name="terms" value="1" required @checked(old('terms')) @error('terms') aria-describedby="terms-error" @enderror>
            <span>I agree to the <a href="https://unreleasedaudio.com/terms" target="_blank" rel="noopener noreferrer">terms</a> and <a href="https://unreleasedaudio.com/privacy" target="_blank" rel="noopener noreferrer">privacy policy</a>.</span>
        </label>
        @error('terms')
            <p id="terms-error" class="auth-error" role="alert">{{ $message }}</p>
        @enderror
    </div>
    <button type="submit" class="auth-submit">Create account</button>
</form>
<p class="auth-switch">Already have an account? <a href="{{ route('login') }}">Sign in</a></p>
@endsection
