@extends('layouts.app')

@section('title', 'Security settings | HackZero')
@include('profile.partials.styles')

@section('content')
<div class="profile-stack">
    @include('profile.partials.heading', ['heading' => 'Security settings', 'description' => 'Keep your account yours.', 'icon' => 'shield'])
    @include('profile.partials.tabs')

    @unless (auth()->user()->is_demo || auth()->user()->hasVerifiedEmail())
        <section class="profile-card">
            <div class="profile-card-header">
                <div>
                    <h2>Email verification</h2>
                    <p>Verify your email address to sign in with a code.</p>
                </div>
                <a href="{{ route('verification.notice') }}" class="button outline">Verify email</a>
            </div>
        </section>
    @endunless

    @unless (auth()->user()->is_demo)
        <section class="profile-card">
            <div class="profile-card-header">
                <div>
                    <h2>Passkeys</h2>
                    <p>Manage the devices and password managers that can sign you in.</p>
                </div>
                <a href="{{ route('passkeys.index') }}" class="button outline">Manage passkeys</a>
            </div>
        </section>
    @endunless

    @if ($canEndSessions)
        <section class="profile-card">
            <div class="profile-card-header">
                <div>
                    <h2>Browser sessions</h2>
                    <p>Sign out of your account on other browsers and devices.</p>
                </div>
            </div>
            <div class="profile-card-body">
                <details @if($errors->userSessions->isNotEmpty()) open @endif>
                    <summary class="button outline">Sign out other sessions</summary>
                    <form method="post" action="{{ route('profile.sessions.destroy') }}" class="profile-confirm">
                        @csrf
                        @method('DELETE')
                        <label for="sessions-password">Current password</label>
                        <input id="sessions-password" name="current_password" type="password" required autocomplete="current-password">
                        @error('current_password', 'userSessions') <p class="profile-error" role="alert">{{ $message }}</p> @enderror
                        <button type="submit">Confirm sign-out</button>
                    </form>
                </details>
            </div>
        </section>
    @endif

    <section class="profile-card">
        <div class="profile-card-header">
            <div>
                <h2>Recent sign-ins</h2>
                <p>The last five sign-ins to this account in a browser.</p>
            </div>
        </div>
        @if ($signIns)
            <ul class="profile-sign-ins">
                @foreach ($signIns as $signIn)
                    @php($time = \Illuminate\Support\Carbon::parse($signIn->signed_in_at))
                    <li>
                        <strong>{{ $signIn->device }}</strong>
                        <span><time datetime="{{ $time->toAtomString() }}">{{ $time->diffForHumans() }}</time>@if ($signIn->ip_address) · {{ $signIn->ip_address }} @endif</span>
                    </li>
                @endforeach
            </ul>
        @else
            <div class="profile-card-body"><p>Nothing here yet. Your next sign-in shows up here.</p></div>
        @endif
        @unless (auth()->user()->is_demo)
            <div class="profile-card-footer profile-security-footer">
                <p>Not you?</p>
                <a href="{{ route('profile.edit') }}#password-form" class="button outline">Change password</a>
            </div>
        @endunless
    </section>
</div>
@endsection
