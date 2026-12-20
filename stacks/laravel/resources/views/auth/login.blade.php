@extends('layouts.app')

@section('title', 'Sign in | HackZero')
@section('content')
<div class="auth-split">
    <section class="panel">
        <p class="ua-kicker">Your account</p>
        <h1 style="margin-top:0.75rem">Sign in</h1>
        <p>Use your Laravel account or continue with the demo workspace.</p>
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
        @if (config('hackzero.demo'))
            <hr style="border:0;border-top:1px solid var(--line);margin:1.5rem 0">
            <p class="ua-label" style="margin-bottom:0.25rem">Demo accounts</p>
            <p style="margin-top:0;font-size:0.85rem;opacity:0.8">Pick one to sign in instantly.</p>
            <div style="display:grid;gap:0.5rem">
                <form method="post" action="{{ route('demo') }}" style="margin:0">
                    @csrf
                    <input type="hidden" name="role" value="member">
                    <button class="outline" type="submit" style="width:100%;justify-content:space-between;border-radius:1rem">
                        <span>Demo Member</span>
                        <span style="font-size:0.8rem;opacity:0.75">member@demo.local →</span>
                    </button>
                </form>
                <form method="post" action="{{ route('demo') }}" style="margin:0">
                    @csrf
                    <input type="hidden" name="role" value="admin">
                    <button class="outline" type="submit" style="width:100%;justify-content:space-between;border-radius:1rem">
                        <span>Demo Admin</span>
                        <span style="font-size:0.8rem;opacity:0.75">admin@demo.local →</span>
                    </button>
                </form>
            </div>
        @endif
    </section>
    <aside class="auth-aside">
        <p class="edition" style="margin:0">HackZero Workspace</p>
        <div>
            <h2 style="font-size:1.75rem;margin-bottom:0.75rem">Ship any MVP from one modular boilerplate.</h2>
            <p style="opacity:0.8">Role-based dashboards, system settings, billing, audit logs, support tickets, and configurable AI RAG — synced across TypeScript, Django, Laravel, and Flutter.</p>
        </div>
        <p style="font-size:0.8rem;opacity:0.7;margin:0">Free-tier-first · Server-verified sessions</p>
    </aside>
</div>
@endsection
