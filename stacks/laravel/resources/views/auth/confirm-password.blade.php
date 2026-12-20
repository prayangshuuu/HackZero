@extends('auth.layout')

@section('title', 'Confirm password')
@section('form')
<div class="auth-intro">
    <h1 id="auth-title">Confirm password</h1>
    <p class="auth-lede">This is a secure area. Please confirm your password before continuing.</p>
</div>
<form method="post" action="{{ route('password.confirm.store') }}" class="auth-fields">
    @csrf
    @include('auth.field', [
        'id' => 'password', 'label' => 'Password', 'type' => 'password', 'autocomplete' => 'current-password',
        'placeholder' => '••••••••', 'autofocus' => true,
    ])
    <button type="submit" class="auth-submit">Confirm</button>
</form>
@endsection
