@extends('layouts.app')

@section('title', 'Account settings | HackZero')
@include('profile.partials.styles')

@section('content')
<div class="profile-stack">
    @include('profile.partials.heading', ['heading' => 'Account settings', 'description' => 'Your name, photo, password and data.', 'icon' => 'user'])
    @include('profile.partials.tabs')

    <div class="profile-grid profile-grid-photo">
        @include('profile.partials.account-information')
        @include('profile.partials.account-photo')
    </div>

    @unless ($user->is_demo)
        @include('profile.partials.account-password')
    @endunless

    <div class="profile-grid">
        <section class="profile-card">
            <div class="profile-card-header">
                <div>
                    <h2>Your data</h2>
                    <p>A copy of your profile, photo and recent sign-ins.</p>
                </div>
            </div>
            <div class="profile-card-body">
                <form method="post" action="{{ route('profile.export') }}">
                    @csrf
                    <button type="submit" class="outline">Get a copy</button>
                </form>
            </div>
        </section>

        @unless ($user->is_demo)
            @include('profile.partials.account-deletion')
        @endunless
    </div>
</div>
@endsection
