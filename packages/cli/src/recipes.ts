import { removePasskeyPackages } from "./composer-lock.ts";
import type { StackId } from "./stacks.ts";

/**
 * A text change to a shared integration file. `find` must occur exactly once
 * in the file as it stands when the edit is applied.
 */
export interface Edit {
  path: string;
  find?: string;
  replace?: string;
  transform?: (contents: string, sharedManifest: string) => string;
}

/**
 * Shared-hook edits that complete each removable feature's removal. Owned
 * paths, packages and the manifest entry come from the stack's features.json.
 *
 * Features are removed dependents first, so an edit is written against the
 * files as they are after every feature that requires it has been removed.
 */
export const RECIPES: Record<StackId, Record<string, Edit[]>> = {
  typescript: {
    "maintenance-mode": [
      { path: "lib/api.ts", find: '  | "maintenance"\n' },
      {
        path: "lib/api-auth.ts",
        find: 'import { maintenanceApplies } from "./maintenance";\n',
      },
      {
        path: "lib/api-auth.ts",
        find: '  if (\n    new URL(request.url).pathname !== "/api/v1/auth/token" &&\n    (await maintenanceApplies(user.role === "admin"))\n  ) {\n    const response = apiError(\n      503,\n      "maintenance",\n      "HackZero is undergoing maintenance.",\n    );\n    response.headers.set("Cache-Control", "no-store");\n    return { ok: false, response };\n  }\n',
      },
      {
        path: "proxy.ts",
        find: 'import { maintenanceApplies } from "./lib/maintenance";\n',
      },
      {
        path: "proxy.ts",
        find: '  if (await maintenanceApplies(session.role === "operator")) {\n    return new NextResponse(\n      "HackZero is undergoing maintenance. Try again later.",\n      {\n        status: 503,\n        headers: { "Cache-Control": "no-store" },\n      },\n    );\n  }\n',
      },
    ],
    auth: [
      {
        path: "app/page.tsx",
        find: '            <ActionLink href="/sign-in">Sign in</ActionLink>\n',
      },
      {
        path: "app/page.tsx",
        find: '          <Panel title="Demo sign-in" heading="h3">\n            <p className="text-sm leading-relaxed text-[var(--ua-muted)]">\n              Start a private session without an account.\n            </p>\n          </Panel>\n          <Panel title="Account and admin access" heading="h3">\n            <p className="text-sm leading-relaxed text-[var(--ua-muted)]">\n              Server-side access checks protect member and operator routes.\n            </p>\n          </Panel>\n',
      },
      {
        path: "components/site-header.tsx",
        find: '          <Link\n            className="inline-flex min-h-10 items-center rounded-full border border-[var(--ua-border)] bg-[var(--ua-panel)] px-4 py-2 transition-colors hover:border-[#FF7F50] hover:bg-[var(--ua-surface)]"\n            href="/sign-in"\n          >\n            Sign in\n          </Link>\n          <Link\n            className="inline-flex min-h-10 items-center rounded-full bg-[#FF7F50] px-4 py-2 text-[#343434] transition-colors hover:bg-[#FF9771]"\n            href="/dashboard"\n          >\n            Dashboard\n          </Link>\n',
      },
      {
        path: ".env.example",
        find:
          "# Use an independently generated, high-entropy value for each key or token.\n" +
          "# A stable session key is required for Vercel sign-in and other multi-instance hosts.\n" +
          "HACKZERO_SESSION_KEY=\n" +
          "# Optional. Leave blank to keep operator access disabled.\n" +
          "HACKZERO_OPERATOR_TOKEN=\n" +
          "# Optional exact public origin, including scheme and port if needed.\n" +
          "HACKZERO_ORIGIN=\n",
      },
    ],
    database: [
      {
        path: ".env.example",
        find:
          "# Optional shared libSQL storage. Without a URL, the workspace uses local SQLite.\n" +
          "HACKZERO_DATABASE_URL=\nHACKZERO_DATABASE_TOKEN=\n" +
          "# Optional local file path. Keep this persistent when self-hosting.\n" +
          "HACKZERO_DATABASE_FILE=\n",
      },
    ],
    profile: [
      {
        path: "app/dashboard/page.tsx",
        find: '  ["/dashboard/profile", "Account profile"],\n',
      },
      {
        path: "app/dashboard/layout.tsx",
        find: '  ["/dashboard/profile", "Account settings"],\n',
      },
    ],
    ai: [
      {
        path: "app/dashboard/page.tsx",
        find: '  ["/dashboard/ai", "AI RAG & provider"],\n',
      },
      {
        path: ".env.example",
        find:
          "# Optional AI provider for RAG generation. Leave blank for local RAG mode.\n" +
          "AI_API_URL=\nAI_API_KEY=\nAI_MODEL=\n",
      },
    ],
    "system-settings": [
      {
        path: "app/dashboard/page.tsx",
        find: '  ["/dashboard/settings", "System settings"],\n',
      },
      {
        path: "app/dashboard/admin/page.tsx",
        find: '  ["/dashboard/settings", "System settings"],\n',
      },
      {
        path: "app/dashboard/layout.tsx",
        find: '  ["/dashboard/settings", "System settings"],\n',
      },
    ],
    "audit-logs": [
      {
        path: "app/dashboard/page.tsx",
        find: '  ["/dashboard/audit-logs", "Audit logs"],\n',
      },
      {
        path: "app/dashboard/admin/page.tsx",
        find: '  ["/dashboard/audit-logs", "Audit logs"],\n',
      },
    ],
    "support-tickets": [
      {
        path: "app/dashboard/page.tsx",
        find: '  ["/dashboard/support", "Support tickets"],\n',
      },
      {
        path: "app/dashboard/layout.tsx",
        find: '  ["/dashboard/support", "Support tickets"],\n',
      },
    ],
  },
  django: {
    registration: [
      { path: "hackzero/settings/base.py", find: '    "signup",\n' },
      {
        path: "hackzero/urls.py",
        find: '    path("register/", include("signup.urls")),\n',
      },
      {
        path: "templates/registration/login.html",
        find: '    <p>New to {{ brand_name|default:"HackZero" }}? <a href="{% url \'signup:register\' %}">Create an account</a></p>\n',
      },
    ],
    referrals: [
      { path: "hackzero/settings/base.py", find: '    "referrals",\n' },
      {
        path: "hackzero/urls.py",
        find: '    path("dashboard/referrals/", include("referrals.urls")),\n',
      },
      {
        path: "templates/dashboard.html",
        find: '  {% if user.has_usable_password %}<a class="button outline" href="{% url \'referrals:index\' %}">Referral program</a>{% endif %}\n',
      },
    ],
    branding: [
      { path: "hackzero/settings/base.py", find: '    "branding",\n' },
      {
        path: "hackzero/settings/base.py",
        find: '                "branding.context.identity",\n',
      },
      {
        path: "hackzero/urls.py",
        find: '    path("dashboard/branding/", include("branding.urls")),\n',
      },
      {
        path: "templates/operator.html",
        find: '  {% if user.has_usable_password %}<a class="button outline" href="{% url \'branding:index\' %}">Branding</a>{% endif %}\n',
      },
    ],
    "api-keys": [
      { path: "hackzero/settings/base.py", find: '    "api_keys",\n' },
      {
        path: "hackzero/urls.py",
        find: '    path("dashboard/api-keys/", include("api_keys.urls")),\n',
      },
      {
        path: "templates/dashboard.html",
        find: '  {% if user.has_usable_password %}<a class="button outline" href="{% url \'api_keys:index\' %}">API keys</a>{% endif %}\n',
      },
    ],
    "help-portal": [
      { path: "hackzero/settings/base.py", find: '    "help_portal",\n' },
      {
        path: "hackzero/urls.py",
        find: '    path("help/", include("help_portal.urls")),\n',
      },
      {
        path: "templates/base.html",
        find: "          <a href=\"{% url 'help_portal:browse' %}\">Help &amp; FAQ</a>\n",
      },
      {
        path: "templates/operator.html",
        find: '  {% if user.has_usable_password %}<a class="button outline" href="{% url \'help_portal:manage\' %}">Help articles</a>{% endif %}\n',
      },
    ],
    "maintenance-mode": [
      { path: "hackzero/settings/base.py", find: '    "maintenance",\n' },
      {
        path: "hackzero/settings/base.py",
        find: '    "maintenance.middleware.MaintenanceMiddleware",\n',
      },
    ],
    "user-management": [
      {
        path: "hackzero/urls.py",
        find: '    path("dashboard/users/", include("user_management.urls")),\n',
      },
      { path: "hackzero/settings/base.py", find: '    "user_management",\n' },
      {
        path: "templates/operator.html",
        find: '  {% if user.has_usable_password %}<a class="button outline" href="{% url \'user_management:index\' %}">Users</a>{% endif %}\n',
      },
    ],
    profile: [
      {
        path: "hackzero/urls.py",
        find: '    path("dashboard/account/", include("account_profile.urls")),\n',
      },
      { path: "hackzero/settings/base.py", find: '    "account_profile",\n' },
      {
        path: "templates/dashboard.html",
        find: '  <a class="button outline" href="{% url \'account_profile:information\' %}">Account settings</a>\n',
      },
      {
        path: "templates/dashboard_navigation.html",
        find: "    <a href=\"{% url 'account_profile:information' %}\">Account settings</a>\n",
      },
    ],
    auth: [
      {
        path: "hackzero/urls.py",
        find: "from django.contrib.auth.views import LogoutView\n",
      },
      { path: "hackzero/urls.py", find: "\nfrom . import accounts\n" },
      {
        path: "hackzero/urls.py",
        find:
          '    path("sign-in/", accounts.SignIn.as_view(), name="signin"),\n' +
          '    path("sign-out/", LogoutView.as_view(), name="signout"),\n' +
          '    path("demo/", accounts.start_demo, name="demo"),\n' +
          '    path("dashboard/", accounts.dashboard, name="dashboard"),\n',
      },
      {
        path: "hackzero/urls.py",
        find: '    path("dashboard/operator/", accounts.operator_dashboard, name="operator"),\n',
      },
      {
        path: "hackzero/settings/base.py",
        find: 'LOGIN_URL = "signin"\nLOGIN_REDIRECT_URL = "dashboard"\nLOGOUT_REDIRECT_URL = "home"\n',
      },
      {
        path: "hackzero/settings/base.py",
        find: '    "tokens",\n',
      },
      {
        path: "hackzero/settings/base.py",
        find: '        "tokens.authentication.BearerTokenAuthentication",\n',
      },
      {
        path: "hackzero/settings/base.py",
        find: 'HACKZERO_API_TOKEN_DAYS = 30\nHACKZERO_API_TOKEN_RATE = "10/min"\n',
      },
      { path: "hackzero/api_urls.py", find: '    "tokens.urls",\n' },
      {
        path: "hackzero/settings/development.py",
        find: "HACKZERO_DEMO = True\n",
      },
      {
        path: "hackzero/settings/production.py",
        find: 'HACKZERO_DEMO = os.environ.get("DJANGO_ALLOW_DEMO") == "1"\n',
      },
      {
        path: "templates/base.html",
        find: '          {% if user.is_authenticated %}\n            <a class="button outline" href="{% url \'dashboard\' %}">Dashboard</a>\n            <form method="post" action="{% url \'signout\' %}">\n              {% csrf_token %}\n              <button class="outline" type="submit">Sign out</button>\n            </form>\n          {% else %}\n            <a class="button outline" href="{% url \'signin\' %}">Sign in</a>\n            <a class="button" href="{% url \'dashboard\' %}">Dashboard</a>\n          {% endif %}\n',
      },
      {
        path: "templates/home.html",
        find: '      <a class="button" href="{% url \'signin\' %}">Sign in</a>\n',
      },
      {
        path: "templates/base.html",
        find: '    {% if user.is_authenticated %}<div class="dashboard-shell">{% include "dashboard_navigation.html" %}{% endif %}\n',
      },
      {
        path: "templates/base.html",
        find: "    {% if user.is_authenticated %}</div>{% endif %}\n",
      },
    ],
    ai: [
      { path: "hackzero/settings/base.py", find: '    "ai",\n' },
      {
        path: "hackzero/urls.py",
        find: '    path("dashboard/ai/", include("ai.urls")),\n',
      },
      {
        path: "hackzero/api_urls.py",
        find: '    "ai.api_urls",\n',
      },
      {
        path: "templates/dashboard.html",
        find: '  <a class="button outline" href="{% url \'ai:index\' %}">AI RAG &amp; provider</a>\n',
      },
    ],
    "system-settings": [
      { path: "hackzero/settings/base.py", find: '    "system_settings",\n' },
      {
        path: "hackzero/urls.py",
        find: '    path("dashboard/settings/", include("system_settings.urls")),\n',
      },
      {
        path: "hackzero/api_urls.py",
        find: '    "system_settings.api_urls",\n',
      },
      {
        path: "templates/operator.html",
        find: '  <a class="button outline" href="{% url \'system_settings:index\' %}">System settings</a>\n',
      },
      {
        path: "templates/dashboard_navigation.html",
        find: "    {% if user.is_staff %}<a href=\"{% url 'system_settings:index' %}\">System settings</a>{% endif %}\n",
      },
    ],
    "audit-logs": [
      { path: "hackzero/settings/base.py", find: '    "audit_logs",\n' },
      {
        path: "hackzero/urls.py",
        find: '    path("dashboard/audit-logs/", include("audit_logs.urls")),\n',
      },
      {
        path: "hackzero/api_urls.py",
        find: '    "audit_logs.api_urls",\n',
      },
      {
        path: "templates/operator.html",
        find: '  <a class="button outline" href="{% url \'audit_logs:index\' %}">Audit logs</a>\n',
      },
    ],
    "support-tickets": [
      { path: "hackzero/settings/base.py", find: '    "support_tickets",\n' },
      {
        path: "hackzero/urls.py",
        find: '    path("dashboard/support/", include("support_tickets.urls")),\n',
      },
      {
        path: "hackzero/api_urls.py",
        find: '    "support_tickets.api_urls",\n',
      },
      {
        path: "templates/dashboard.html",
        find: '  <a class="button outline" href="{% url \'support_tickets:index\' %}">Support tickets</a>\n',
      },
      {
        path: "templates/dashboard_navigation.html",
        find: "    <a href=\"{% url 'support_tickets:index' %}\">Support tickets</a>\n",
      },
    ],
  },
  laravel: {
    "email-sign-in": [
      {
        path: "routes/web.php",
        find: "require __DIR__.'/email_sign_in.php';\n",
      },
      {
        path: "resources/views/auth/login.blade.php",
        find: "@if (Route::has('login.code'))\n    @include('email-sign-in.button')\n@endif\n",
      },
    ],
    "api-keys": [
      {
        path: "routes/web.php",
        find: "    require __DIR__.'/api_tokens_web.php';\n",
      },
      {
        path: "resources/views/layouts/account-links.blade.php",
        find: "        ['api-tokens.index', 'API tokens', 'api-tokens.*', 'M15.5 3a5.5 5.5 0 0 0-4.9 8l-7.6 7.5V22h4v-3h3v-3l2.7-2.7a5.5 5.5 0 1 0 2.8-10.3zM17 7h.01'],\n",
      },
    ],
    passkeys: [
      ...[
        { path: "routes/web.php", find: "require __DIR__.'/passkeys.php';\n" },
        {
          path: "bootstrap/providers.php",
          find: "use App\\Providers\\PlatformPasskeyServiceProvider;\n",
        },
        {
          path: "bootstrap/providers.php",
          find: "    PlatformPasskeyServiceProvider::class,\n",
        },
        {
          path: "app/Models/User.php",
          find: "use Laravel\\Passkeys\\Contracts\\PasskeyUser;\n",
        },
        {
          path: "app/Models/User.php",
          find: "use Laravel\\Passkeys\\PasskeyAuthenticatable;\n",
        },
        {
          path: "app/Models/User.php",
          find: "implements MustVerifyEmail, PasskeyUser",
          replace: "implements MustVerifyEmail",
        },
        {
          path: "app/Models/User.php",
          find: "use Notifiable, PasskeyAuthenticatable;",
          replace: "use Notifiable;",
        },
        {
          path: "resources/views/auth/login.blade.php",
          find: "@include('passkeys.login')\n",
        },
        {
          path: "resources/views/profile/security.blade.php",
          find: '    @unless (auth()->user()->is_demo)\n        <section class="profile-card">\n            <div class="profile-card-header">\n                <div>\n                    <h2>Passkeys</h2>\n                    <p>Manage the devices and password managers that can sign you in.</p>\n                </div>\n                <a href="{{ route(\'passkeys.index\') }}" class="button outline">Manage passkeys</a>\n            </div>\n        </section>\n    @endunless\n\n',
        },
        {
          path: "composer.json",
          find: '"laravel/framework": "^13.0",\n        "laravel/passkeys": "^0.3"',
          replace: '"laravel/framework": "^13.0"',
        },
      ],
      { path: "composer.lock", transform: removePasskeyPackages },
    ],
    "user-management": [
      {
        path: "routes/web.php",
        find: "require __DIR__.'/user_management.php';\n",
      },
      {
        path: "resources/views/layouts/sidebar.blade.php",
        find: "            ['users.index', 'Users', 'users.*'],\n",
      },
      {
        path: "resources/views/dashboard/operator.blade.php",
        find: "        ['route' => 'users.index', 'tag' => 'Accounts', 'title' => 'Users', 'description' => 'Manage user accounts and platform access.'],\n",
      },
    ],
    "help-portal": [
      { path: "routes/web.php", find: "require __DIR__.'/help.php';\n" },
      {
        path: "resources/views/layouts/sidebar.blade.php",
        find: "            ['help.index', 'Help & FAQ'],\n",
      },
      {
        path: "resources/views/layouts/sidebar.blade.php",
        find: "            ['help.manage.index', 'Help & FAQ Portal', 'help.manage.*'],\n",
      },
      {
        path: "resources/views/dashboard/operator.blade.php",
        find: "        ['route' => 'help.manage.index', 'tag' => 'Help', 'title' => 'Help & FAQ Portal', 'description' => 'Manage public help articles.'],\n",
      },
      {
        path: "resources/views/layouts/app-footer.blade.php",
        find: "            @if (Route::has('help.index'))\n                <a href=\"{{ route('help.index') }}\">Help &amp; FAQ</a>\n            @endif\n",
      },
    ],
    referrals: [
      { path: "routes/web.php", find: "require __DIR__.'/referrals.php';\n" },
      {
        path: "resources/views/layouts/sidebar.blade.php",
        find: "            ['referrals.index', 'Referral program', 'referrals.*'],\n",
      },
      {
        path: "app/Http/Controllers/SessionController.php",
        find: "use App\\Models\\ReferralCode;\n",
      },
      {
        path: "app/Http/Controllers/SessionController.php",
        find: "use Illuminate\\Support\\Facades\\DB;\n",
      },
      {
        path: "app/Http/Controllers/SessionController.php",
        find: "        $request->session()->forget('referral_code');\n",
      },
      {
        path: "app/Http/Controllers/SessionController.php",
        find: "            DB::transaction(function () use ($user, $request): void {\n                $user->save();\n                ReferralCode::attribute($user, $request->session()->get('referral_code'));\n            });\n",
        replace: "            $user->save();\n",
      },
    ],
    "maintenance-mode": [
      {
        path: "bootstrap/app.php",
        find: "use App\\Http\\Middleware\\PlatformMaintenance;\n",
      },
      {
        path: "bootstrap/app.php",
        find: "        $middleware->appendToGroup('web', PlatformMaintenance::class);\n",
      },
      {
        path: "routes/api.php",
        find: "use App\\Http\\Middleware\\PlatformMaintenance;\n",
      },
      {
        path: "routes/api.php",
        find: "Route::middleware([AuthenticateApiToken::class, PlatformMaintenance::class])",
        replace: "Route::middleware(AuthenticateApiToken::class)",
      },
    ],
    branding: [
      { path: "routes/web.php", find: "require __DIR__.'/branding.php';\n" },
      {
        path: "resources/views/layouts/sidebar.blade.php",
        find: "            ['branding.index', 'Branding'],\n",
      },
      {
        path: "bootstrap/app.php",
        find: "use App\\Http\\Middleware\\ApplyPlatformBranding;\n",
      },
      {
        path: "bootstrap/app.php",
        find: "        $middleware->appendToGroup('web', ApplyPlatformBranding::class);\n",
      },
    ],
    auth: [
      {
        path: "routes/web.php",
        find:
          "use App\\Http\\Controllers\\DashboardController;\n" +
          "use App\\Http\\Controllers\\SessionController;\n",
      },
      {
        path: "routes/web.php",
        find:
          "\nRoute::middleware('guest')->group(function (): void {\n" +
          "    Route::view('/sign-in', 'auth.login')->name('login');\n" +
          "    Route::post('/sign-in', [SessionController::class, 'store'])->middleware('throttle:8,1')->name('login.store');\n" +
          "    Route::view('/register', 'auth.register')->name('register');\n" +
          "    Route::post('/register', [SessionController::class, 'register'])->middleware('throttle:8,1,register')->name('register.store');\n" +
          "    Route::post('/demo', [SessionController::class, 'demo'])->middleware('throttle:8,1')->name('demo');\n" +
          "});\n" +
          "\nRoute::middleware('auth')->group(function (): void {\n" +
          "    Route::post('/sign-out', [SessionController::class, 'destroy'])->name('logout');\n" +
          "    Route::get('/dashboard', [DashboardController::class, 'index'])->name('dashboard');\n" +
          "    Route::get('/dashboard/operator', [DashboardController::class, 'operator'])->name('operator');\n" +
          "    require __DIR__.'/account.php';\n" +
          "});\n",
      },
      {
        path: "routes/web.php",
        find:
          "\nrequire __DIR__.'/account_webhooks.php';\n" +
          "require __DIR__.'/auth.php';\n",
      },
      {
        path: "bootstrap/providers.php",
        find:
          "use App\\Providers\\AccountWebhookServiceProvider;\n" +
          "\n" +
          "return [\n" +
          "    AccountWebhookServiceProvider::class,\n" +
          "];\n",
        replace: "return [];\n",
      },
      {
        path: "bootstrap/app.php",
        find: "        commands: __DIR__.'/../routes/console.php',\n",
      },
      {
        path: "resources/views/layouts/app.blade.php",
        find:
          "    @auth\n" +
          '        <link rel="stylesheet" href="{{ asset(\'navigation.css\') }}">\n' +
          "        <script src=\"{{ asset('navigation.js') }}\" defer></script>\n" +
          "    @endauth\n",
      },
      {
        path: "resources/views/layouts/app.blade.php",
        find: "@auth\n" + "    @include('layouts.navigation')\n" + "@else\n",
      },
      {
        path: "resources/views/layouts/app.blade.php",
        find:
          "                @if (Route::has('login'))\n" +
          '                    <a class="button outline" href="{{ route(\'login\') }}">Sign in</a>\n' +
          '                    <a class="button" href="{{ route(\'register\') }}">Create account</a>\n' +
          "                @endif\n",
      },
      {
        path: "resources/views/layouts/app.blade.php",
        find:
          "@endauth\n" +
          '<main id="main" tabindex="-1" @auth class="app-main" @endauth>',
        replace: '<main id="main" tabindex="-1">',
      },
      {
        path: "resources/views/layouts/app.blade.php",
        find: "@auth\n    @include('layouts.app-footer')\n@else\n",
      },
      {
        path: "resources/views/layouts/app.blade.php",
        find: "</footer>\n@endauth\n",
        replace: "</footer>\n",
      },
      {
        path: "resources/views/home.blade.php",
        find: '            <a class="button" href="{{ route(\'login\') }}">Sign in</a>\n',
      },
      {
        path: "config/hackzero.php",
        find: "    'demo' => env('HACKZERO_DEMO', env('APP_ENV') === 'local'),\n",
      },
      {
        path: ".env.example",
        find:
          "# Optional server-approved HTTPS destination and pinned public IPv4 for account webhook delivery.\n" +
          "HACKZERO_WEBHOOK_RECEIVER_URL=\nHACKZERO_WEBHOOK_RECEIVER_IP=\n",
      },
      { path: ".env.example", find: "HACKZERO_DEMO=true\n" },
      {
        path: "config/hackzero.php",
        find: "    'api_token_days' => 30,\n",
      },
      {
        path: "routes/api.php",
        find:
          "use App\\Http\\Controllers\\Api\\TokenController;\n" +
          "use App\\Http\\Middleware\\AuthenticateApiToken;\n",
      },
      {
        path: "routes/api.php",
        find:
          "\nRoute::post('/auth/token', [TokenController::class, 'store'])->middleware('throttle:10,1');\n" +
          "Route::middleware(AuthenticateApiToken::class)->group(function (): void {\n" +
          "    Route::delete('/auth/token', [TokenController::class, 'destroy']);\n" +
          "    Route::get('/me', [TokenController::class, 'me']);\n" +
          "});\n",
      },
    ],
    ai: [
      {
        path: "resources/views/layouts/sidebar.blade.php",
        find: "            ['ai.index', 'AI RAG & provider'],\n",
      },
      {
        path: "routes/web.php",
        find: "use App\\Http\\Controllers\\AiController;\n",
      },
      {
        path: "routes/web.php",
        find: "    Route::match(['get', 'post'], '/dashboard/ai', [AiController::class, 'index'])->name('ai.index');\n",
      },
      {
        path: "routes/api.php",
        find: "use App\\Http\\Controllers\\Api\\AiApiController;\n",
      },
      {
        path: "routes/api.php",
        find:
          "\n    // ai\n" +
          "    Route::get('/ai/config', [AiApiController::class, 'config']);\n" +
          "    Route::put('/ai/config', [AiApiController::class, 'updateConfig']);\n" +
          "    Route::get('/ai/documents', [AiApiController::class, 'documents']);\n" +
          "    Route::post('/ai/documents', [AiApiController::class, 'storeDocument']);\n" +
          "    Route::delete('/ai/documents/{id}', [AiApiController::class, 'deleteDocument']);\n" +
          "    Route::post('/ai/query', [AiApiController::class, 'query']);\n",
      },
      {
        path: "resources/views/dashboard/index.blade.php",
        find: "        ['route' => 'ai.index', 'tag' => 'AI', 'title' => 'AI RAG & provider', 'description' => 'Ask questions and browse the document tools.'],\n",
      },
      {
        path: "config/hackzero.php",
        find:
          "    'ai' => [\n" +
          "        'url' => env('AI_API_URL'),\n" +
          "        'key' => env('AI_API_KEY', env('OPENAI_API_KEY')),\n" +
          "        'model' => env('AI_MODEL', env('HACKZERO_OPENAI_MODEL', 'local-rag')),\n" +
          "    ],\n",
      },
      {
        path: ".env.example",
        find:
          "# Optional staff-only OpenAI replies. Local chat guidance needs neither value.\n" +
          "AI_API_URL=\nAI_API_KEY=\nAI_MODEL=\n",
      },
    ],
    "system-settings": [
      {
        path: "resources/views/layouts/sidebar.blade.php",
        find: "            ['settings.index', 'System settings'],\n",
      },
      {
        path: "routes/web.php",
        find: "use App\\Http\\Controllers\\SystemSettingsController;\n",
      },
      {
        path: "routes/web.php",
        find:
          "    Route::get('/dashboard/settings', [SystemSettingsController::class, 'index'])->name('settings.index');\n" +
          "    Route::post('/dashboard/settings', [SystemSettingsController::class, 'update'])->name('settings.update');\n" +
          "    Route::delete('/dashboard/settings', [SystemSettingsController::class, 'destroy'])->name('settings.destroy');\n",
      },
      {
        path: "routes/api.php",
        find: "use App\\Http\\Controllers\\Api\\SystemSettingsApiController;\n",
      },
      {
        path: "routes/api.php",
        find:
          "\n    // system-settings\n" +
          "    Route::get('/settings', [SystemSettingsApiController::class, 'show']);\n" +
          "    Route::patch('/settings', [SystemSettingsApiController::class, 'update']);\n",
      },
      {
        path: "resources/views/dashboard/index.blade.php",
        find: "        ['route' => 'settings.index', 'title' => 'System settings', 'description' => 'Review platform configuration.', 'icon' => 'M4 7h16M4 17h16M8 4v6m8 4v6'],\n",
      },
      {
        path: "resources/views/dashboard/operator.blade.php",
        find: "        ['route' => 'settings.index', 'tag' => 'Settings', 'title' => 'System settings', 'description' => 'Manage platform settings and feature availability.'],\n",
      },
    ],
    "audit-logs": [
      {
        path: "resources/views/layouts/sidebar.blade.php",
        find: "            ['audit_logs.index', 'Audit logs'],\n",
      },
      {
        path: "routes/web.php",
        find: "use App\\Http\\Controllers\\AuditLogsController;\n",
      },
      {
        path: "routes/web.php",
        find: "    Route::get('/dashboard/audit-logs', [AuditLogsController::class, 'index'])->name('audit_logs.index');\n",
      },
      {
        path: "routes/api.php",
        find: "use App\\Http\\Controllers\\Api\\AuditLogsApiController;\n",
      },
      {
        path: "routes/api.php",
        find:
          "\n    // audit-logs\n" +
          "    Route::get('/audit-logs', [AuditLogsApiController::class, 'index']);\n" +
          "    Route::get('/audit-logs/{id}', [AuditLogsApiController::class, 'show'])->whereNumber('id');\n",
      },
      {
        path: "resources/views/dashboard/operator.blade.php",
        find: "        ['route' => 'audit_logs.index', 'tag' => 'Activity', 'title' => 'Audit logs', 'description' => 'Review recorded changes to the platform.'],\n",
      },
    ],
    "support-tickets": [
      {
        path: "resources/views/layouts/app-footer.blade.php",
        find:
          "            @if (Route::has('support.index'))\n" +
          "                <a href=\"{{ route('support.index') }}\">Support</a>\n" +
          "            @endif\n",
      },
      {
        path: "resources/views/layouts/sidebar.blade.php",
        find: "            ['support.index', 'Support tickets'],\n",
      },
      {
        path: "routes/web.php",
        find: "use App\\Http\\Controllers\\SupportTicketsController;\n",
      },
      {
        path: "routes/web.php",
        find:
          "    Route::get('/dashboard/support', [SupportTicketsController::class, 'index'])->name('support.index');\n" +
          "    Route::post('/dashboard/support', [SupportTicketsController::class, 'store'])->name('support.store');\n" +
          "    Route::post('/dashboard/support/{id}', [SupportTicketsController::class, 'update'])->whereNumber('id')->name('support.update');\n" +
          "    Route::get('/dashboard/support/{id}', [SupportTicketsController::class, 'show'])->whereNumber('id')->name('support.show');\n" +
          "    Route::patch('/dashboard/support/{id}', [SupportTicketsController::class, 'editContent'])->whereNumber('id')->name('support.content');\n" +
          "    Route::delete('/dashboard/support/{id}', [SupportTicketsController::class, 'destroy'])->whereNumber('id')->name('support.destroy');\n",
      },
      {
        path: "routes/api.php",
        find: "use App\\Http\\Controllers\\Api\\SupportTicketsApiController;\n",
      },
      {
        path: "routes/api.php",
        find:
          "\n    // support-tickets\n" +
          "    Route::get('/support-tickets', [SupportTicketsApiController::class, 'index']);\n" +
          "    Route::post('/support-tickets', [SupportTicketsApiController::class, 'store']);\n" +
          "    Route::get('/support-tickets/{id}', [SupportTicketsApiController::class, 'show'])->whereNumber('id');\n" +
          "    Route::patch('/support-tickets/{id}', [SupportTicketsApiController::class, 'update'])->whereNumber('id');\n",
      },
      {
        path: "resources/views/dashboard/index.blade.php",
        find: "        ['route' => 'support.index', 'tag' => 'Support', 'title' => 'Support tickets', 'description' => 'Open a request or check on an existing ticket.'],\n",
      },
      {
        path: "resources/views/dashboard/operator.blade.php",
        find: "        ['route' => 'support.index', 'tag' => 'Support', 'title' => 'Support queue', 'description' => 'Review open and in-progress tickets.'],\n",
      },
    ],
  },
  flutter: {
    auth: [
      {
        path: "lib/screens/home_screen.dart",
        find: "import '../services/auth_service.dart';\nimport 'sign_in_screen.dart';\n",
      },
      {
        path: "lib/screens/home_screen.dart",
        find: "  String _sessionLabel = 'Not signed in';\n",
      },
      {
        path: "lib/screens/home_screen.dart",
        find:
          "          // Optional auth card. HackZero tooling adds and removes this block.\n" +
          "          Card(\n" +
          "            child: ListTile(\n" +
          "              title: Text(_sessionLabel),\n" +
          "              trailing: FilledButton(\n" +
          "                onPressed: () {\n" +
          "                  Navigator.of(context).push(\n" +
          "                    MaterialPageRoute<void>(\n" +
          "                      builder: (_) => SignInScreen(\n" +
          "                        client: widget.client,\n" +
          "                        onSignedIn: (ApiUser user) {\n" +
          "                          setState(\n" +
          "                            () => _sessionLabel = '${user.name} (${user.role})',\n" +
          "                          );\n" +
          "                        },\n" +
          "                      ),\n" +
          "                    ),\n" +
          "                  );\n" +
          "                },\n" +
          "                child: const Text('Sign In'),\n" +
          "              ),\n" +
          "            ),\n" +
          "          ),\n",
      },
    ],
    "system-settings": [
      {
        path: "lib/screens/home_screen.dart",
        find: "import 'system_settings_screen.dart';\n",
      },
      {
        path: "lib/screens/home_screen.dart",
        find: "      ('System Settings', (_) => SystemSettingsScreen(client: widget.client)),\n",
      },
    ],
    "audit-logs": [
      {
        path: "lib/screens/home_screen.dart",
        find: "import 'audit_logs_screen.dart';\n",
      },
      {
        path: "lib/screens/home_screen.dart",
        find: "      ('Audit Logs', (_) => AuditLogsScreen(client: widget.client)),\n",
      },
    ],
    "support-tickets": [
      {
        path: "lib/screens/home_screen.dart",
        find: "import 'support_tickets_screen.dart';\n",
      },
      {
        path: "lib/screens/home_screen.dart",
        find: "      ('Support Tickets', (_) => SupportTicketsScreen(client: widget.client)),\n",
      },
    ],
    ai: [
      {
        path: "lib/screens/home_screen.dart",
        find: "import 'ai_screen.dart';\n",
      },
      {
        path: "lib/screens/home_screen.dart",
        find: "      ('AI RAG', (_) => AiScreen(client: widget.client)),\n",
      },
    ],
  },
};
