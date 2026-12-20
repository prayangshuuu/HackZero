@extends('layouts.app')

@section('title', 'Operator dashboard | HackZero')
@section('content')
<h1>Operator dashboard</h1>
<p>This dashboard is available to staff accounts.</p>
<a class="button outline" href="{{ route('dashboard') }}">Back to dashboard</a>
@endsection
