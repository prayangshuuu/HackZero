@extends('layouts.app')

@section('title', 'Sign in | HackZero')
@section('content')
<h1>Sign in</h1>
<div class="columns">
    <section class="panel">
        <h2>Laravel account</h2>
        <form method="post" action="{{ route('login.store') }}">
            @csrf
            <label for="email">Email address</label>
            <input id="email" name="email" type="email" autocomplete="username" value="{{ old('email') }}" required>
            @error('email') <p class="error" role="alert">{{ $message }}</p> @enderror
            <label for="password">Password</label>
            <input id="password" name="password" type="password" autocomplete="current-password" required>
            @error('password') <p class="error" role="alert">{{ $message }}</p> @enderror
            <button type="submit">Sign in</button>
        </form>
    </section>
    @if (config('hackzero.demo'))
        <section class="panel">
            <h2>Demo workspace</h2>
            <p>Try the member dashboard without an existing account.</p>
            <form method="post" action="{{ route('demo') }}">
                @csrf
                <button type="submit">Continue with demo</button>
            </form>
        </section>
    @endif
</div>
@endsection
