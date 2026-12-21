<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Maintenance | HackZero</title>
    <link rel="stylesheet" href="{{ asset('site.css') }}">
    <link rel="stylesheet" href="{{ asset('foundation.css') }}">
</head>
<body>
<main>
    @include('foundation.header', [
        'eyebrow' => 'Platform status', 'heading' => 'We’ll be back shortly',
        'description' => 'The platform is temporarily down for maintenance.',
        'icon' => 'M3 12h4l3-8 4 16 3-8h4',
        'action' => ['url' => route('login'), 'label' => 'Staff sign in'],
    ])
    @auth
        <form method="post" action="{{ route('logout') }}">
            @csrf
            <button class="outline">Sign out</button>
        </form>
    @endauth
</main>
</body>
</html>
