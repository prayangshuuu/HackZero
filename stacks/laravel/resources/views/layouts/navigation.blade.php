<aside class="app-sidebar">
    @include('layouts.sidebar')
</aside>

<dialog class="app-drawer" id="app-drawer" aria-label="Navigation">
    <form method="dialog" class="drawer-close">
        <button class="icon-button" type="submit" aria-label="Close navigation" autofocus>×</button>
    </form>
    @include('layouts.sidebar')
</dialog>

<header class="app-topbar">
    <button class="icon-button drawer-toggle" type="button" aria-label="Open navigation" aria-controls="app-drawer" aria-expanded="false">
        <span class="menu-icon" aria-hidden="true"></span>
    </button>
    <div class="app-account-actions">
        @include('layouts.theme-toggle')
        @if (Route::has('workspace.index'))
            <a class="icon-button workspace-bell" href="{{ route('workspace.index') }}#notifications" aria-label="Notifications">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0"/></svg>
            </a>
        @endif
        <details class="account-menu">
            <summary>
                <span class="account-avatar" aria-hidden="true">{{ mb_strtoupper(mb_substr(auth()->user()->name, 0, 1)) }}</span>
                <span class="account-name">{{ auth()->user()->name }}</span>
            </summary>
            <div class="account-menu-body">
                <div class="account-menu-identity">
                    <strong>{{ auth()->user()->name }}</strong>
                    <span>{{ auth()->user()->email }}</span>
                </div>
                <div class="account-menu-links">
                    @include('layouts.account-links')
                </div>
                <form method="post" action="{{ route('logout') }}">
                    @csrf
                    <button class="button outline" type="submit">Sign out</button>
                </form>
            </div>
        </details>
    </div>
</header>
