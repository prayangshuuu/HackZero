@extends('layouts.app')
@section('title', 'Referral program | HackZero')
@section('content')
<div class="foundation-stack">
    @include('foundation.header', [
        'eyebrow' => 'Your account', 'heading' => 'Referral program',
        'description' => 'Invite a friend and track who signed up through your links.',
        'icon' => 'M10 13a5 5 0 0 0 7 .5l3-3a5 5 0 0 0-7-7l-2 2m3 5a5 5 0 0 0-7-.5l-3 3a5 5 0 0 0 7 7l2-2',
    ])
    <form class="panel foundation-form" method="post" action="{{ route('referrals.store') }}">
        @csrf
        <label>Link name <input name="name" value="{{ old('name') }}" maxlength="80" required></label>
        <div><button>Create referral link</button></div>
    </form>
    @forelse ($codes as $code)
        <section class="panel">
            <h2>{{ $code->name }}</h2>
            <p>{{ $signUps[$code->code] ?? 0 }} {{ Str::plural('sign-up', $signUps[$code->code] ?? 0) }}</p>
            <form class="foundation-form" method="post" action="{{ route('referrals.update', $code->id) }}">
                @csrf
                @method('PATCH')
                <label>Share link <input type="url" value="{{ route('referrals.join', $code->code) }}" readonly></label>
                <label>Link name <input name="name" value="{{ $code->name }}" maxlength="80" required></label>
                <input type="hidden" name="active" value="0">
                <label class="foundation-check"><input type="checkbox" name="active" value="1" @checked($code->active)> Active</label>
                <div><button>Save link</button></div>
            </form>
            <form method="post" action="{{ route('referrals.destroy', $code->id) }}">
                @csrf
                @method('DELETE')
                <button class="outline">Delete link</button>
            </form>
        </section>
    @empty
        <p>No referral links yet.</p>
    @endforelse
</div>
@endsection
