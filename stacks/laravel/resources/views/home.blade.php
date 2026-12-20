@extends('layouts.app')

@section('content')
<section class="hero">
    <div>
        <p class="edition">Laravel / PHP edition</p>
        <h1>HackZero</h1>
        <p class="intro">Start from a native Laravel workspace and a role-based dashboard.</p>
        <div class="actions">
            <a class="button" href="{{ route('login') }}">Open workspace</a>
            <a class="button outline" href="{{ url('/health') }}">Check health</a>
        </div>
    </div>
    <section class="panel">
        <h2>Run locally</h2>
        <pre><code>cd stacks/laravel
composer install
cp -n .env.example .env
php artisan key:generate
touch database/database.sqlite
php artisan migrate
php artisan serve</code></pre>
    </section>
</section>
@endsection
