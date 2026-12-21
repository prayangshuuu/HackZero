@extends('layouts.app')
@section('title', $account->name.' | HackZero')
@section('content')
<div class="foundation-stack">
    @include('foundation.header', [
        'eyebrow' => 'Administration', 'heading' => $account->name,
        'description' => $account->email,
        'icon' => 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0z',
        'action' => ['url' => route('users.index'), 'label' => 'All users'],
    ])
    <section class="panel">
        <h2>Account details</h2>
        <dl>
            <dt>Role</dt><dd>{{ $account->is_staff ? 'Staff' : 'Member' }}</dd>
            <dt>Email status</dt><dd>{{ $account->hasVerifiedEmail() ? 'Verified' : 'Unverified' }}</dd>
            <dt>Created</dt><dd>{{ $account->created_at?->format('M d, Y') }}</dd>
        </dl>
        @unless (auth()->user()->is($account))
            <a class="button outline" href="{{ route('users.edit', $account) }}">Edit user</a>
            <form class="foundation-form" method="post" action="{{ route('users.destroy', $account) }}">
                @csrf
                @method('DELETE')
                <label class="foundation-check"><input type="checkbox" name="confirm" value="1" required> Confirm permanent deletion of this account</label>
                <div><button class="outline">Delete user</button></div>
            </form>
        @endunless
    </section>
</div>
@endsection
