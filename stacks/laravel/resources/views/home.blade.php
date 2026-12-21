@extends('layouts.app')

@section('content')
<section class="hero landing-hero">
    <div>
        <p class="edition">Laravel / PHP edition</p>
        <h1>Build your next project with {{ request()->attributes->get('platformBranding')?->name ?? 'HackZero' }}.</h1>
        <p class="intro">{{ request()->attributes->get('platformBranding')?->tagline ?: 'Start from a clean Laravel app and install the starter kits you need.' }}</p>
        <div class="actions">
            <a class="button" href="{{ route('login') }}">Open workspace</a>
            <a class="button outline" href="{{ url('/health') }}">Check health</a>
        </div>
    </div>
    <section class="panel landing-setup" aria-labelledby="local-setup">
        <h2 id="local-setup">Run locally</h2>
        <pre><code>composer install
cp -n .env.example .env
php artisan key:generate
touch database/database.sqlite
php artisan migrate
php artisan serve</code></pre>
    </section>
</section>
@endsection
