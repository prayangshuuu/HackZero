@extends('layouts.app')
@section('title', 'Users | HackZero')
@section('content')
<div class="foundation-stack">
    @include('foundation.header', [
        'eyebrow' => 'Administration', 'heading' => 'Users',
        'description' => 'Invite and manage users, assign roles, and control platform access.',
        'icon' => 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.87M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0zm4-3.87a4 4 0 0 1 0 7.75',
        'action' => ['url' => route('users.create'), 'label' => 'Add user'],
    ])
    <section class="panel">
        <form class="foundation-actions" method="get" action="{{ route('users.index') }}" role="search">
            <input type="search" name="search" value="{{ $search }}" placeholder="Name or email" maxlength="100" aria-label="Search users">
            <select name="role" aria-label="Filter by role">
                <option value="">All roles</option>
                <option value="staff" @selected($role === 'staff')>Staff</option>
                <option value="member" @selected($role === 'member')>Members</option>
            </select>
            <button>Search</button>
        </form>
        @if ($accounts->isEmpty())
            <p>No users found.</p>
        @else
            <div class="foundation-scroll">
                <table class="foundation-table">
                    <thead><tr><th scope="col">User</th><th scope="col">Email</th><th scope="col">Role</th><th scope="col">Created</th></tr></thead>
                    <tbody>
                        @foreach ($accounts as $account)
                            <tr>
                                <td><a href="{{ route('users.show', $account) }}">{{ $account->name }}</a></td>
                                <td>{{ $account->email }}</td>
                                <td>{{ $account->is_staff ? 'Staff' : 'Member' }}</td>
                                <td>{{ $account->created_at?->format('M d, Y') }}</td>
                            </tr>
                        @endforeach
                    </tbody>
                </table>
            </div>
        @endif
        @include('foundation.pagination', ['items' => $accounts])
    </section>
</div>
@endsection
