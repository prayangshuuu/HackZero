@extends('layouts.app')
@section('title', ($account ? 'Edit user' : 'Add user').' | HackZero')
@section('content')
<div class="foundation-stack">
    @include('foundation.header', [
        'eyebrow' => 'Administration', 'heading' => $account ? 'Edit user' : 'Add user',
        'description' => 'Manage account information and platform access.',
        'icon' => 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0z',
        'action' => ['url' => route('users.index'), 'label' => 'All users'],
    ])
    <form class="panel foundation-form" method="post" action="{{ $account ? route('users.update', $account) : route('users.store') }}">
        @csrf
        @if ($account) @method('PUT') @endif
        <label>Name <input name="name" autocomplete="off" required maxlength="120" value="{{ old('name', $account?->name) }}"></label>
        <label>Email <input name="email" type="email" autocomplete="off" required maxlength="254" value="{{ old('email', $account?->email) }}"></label>
        <label>Role
            <select name="role">
                <option value="member" @selected(old('role', $account?->is_staff ? 'staff' : 'member') === 'member')>Member</option>
                <option value="staff" @selected(old('role', $account?->is_staff ? 'staff' : 'member') === 'staff')>Staff</option>
            </select>
        </label>
        <label>{{ $account ? 'New password (optional)' : 'Password' }}
            <input name="password" type="password" minlength="12" maxlength="72" autocomplete="new-password" @required(! $account)>
        </label>
        <label>Confirm password <input name="password_confirmation" type="password" minlength="12" maxlength="72" autocomplete="new-password" @required(! $account)></label>
        <div><button>{{ $account ? 'Save changes' : 'Create user' }}</button></div>
    </form>
</div>
@endsection
