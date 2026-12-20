@extends('layouts.app')

@section('title', 'Billing & Plans | HackZero')
@section('content')
@include('layouts.page-heading', ['heading' => 'Billing & Plans'])
@if ($message !== '')
    <p class="panel">{{ $message }}</p>
@endif

<section class="panel">
    <h2>Current Subscription</h2>
    <p>Plan: <strong>{{ $subscription['planName'] }}</strong> ({{ $subscription['status'] }}) | Mode: <strong>{{ $subscription['mode'] }}</strong></p>
</section>

<div class="columns" style="margin-top: 1.25rem">
    @foreach ($plans as $plan)
        <section class="panel">
            <h3>{{ $plan['name'] }}</h3>
            <p class="metric">${{ number_format($plan['priceCents'] / 100, 0) }}<span style="font-size:0.9rem;font-weight:500">/mo</span></p>
            <form method="post" action="{{ route('billing.index') }}" style="margin-top:0.75rem">
                @csrf
                <input type="hidden" name="plan_id" value="{{ $plan['id'] }}">
                <button class="button {{ $plan['id'] === $subscription['planId'] ? 'outline' : '' }}" type="submit">
                    {{ $plan['id'] === $subscription['planId'] ? 'Current plan' : 'Select '.$plan['name'] }}
                </button>
            </form>
        </section>
    @endforeach
</div>

<section class="panel">
    <h2>Invoice History</h2>
    <ul class="workspace-list">
        @forelse ($invoices as $inv)
            <li>
                <strong>{{ $inv->invoice_number }}</strong> — {{ $inv->plan_name }} ({{ $inv->currency }} {{ number_format($inv->amount_cents / 100, 2) }}) · {{ $inv->status }}
            </li>
        @empty
            <li>No invoices yet.</li>
        @endforelse
    </ul>
</section>
@endsection
