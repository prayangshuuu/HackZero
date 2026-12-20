<footer class="site-footer app-footer">
    <div>
        <nav aria-label="Footer">
            <a href="{{ route('home') }}">Home</a>
            @if (Route::has('profile.edit'))
                <a href="{{ route('profile.edit') }}">Account settings</a>
                <a href="{{ route('profile.security') }}">Security settings</a>
            @endif
            @if (Route::has('support.index'))
                <a href="{{ route('support.index') }}">Help</a>
            @endif
            <a href="{{ url('/health') }}">System health</a>
        </nav>
        <p>© {{ now()->year }} HackZero</p>
    </div>
</footer>
