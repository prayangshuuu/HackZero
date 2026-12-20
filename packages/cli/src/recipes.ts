import type { StackId } from "./stacks.ts";

/**
 * A text change to a shared integration file. `find` must occur exactly once
 * in the file as it stands when the edit is applied.
 */
export interface Edit {
  path: string;
  find: string;
  replace?: string;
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
    auth: [
      {
        path: "app/page.tsx",
        find: '            <ActionLink href="/sign-in">Try the demo</ActionLink>\n',
      },
      {
        path: "app/page.tsx",
        find:
          '          <Panel title="Demo workspace" heading="h3">\n' +
          '            <p className="text-slate-300">\n' +
          "              Start a private session without an account.\n" +
          "            </p>\n" +
          "          </Panel>\n" +
          '          <Panel title="Role-based dashboard" heading="h3">\n' +
          '            <p className="text-slate-300">\n' +
          "              Server-side access checks protect member and operator routes.\n" +
          "            </p>\n" +
          "          </Panel>\n",
      },
      {
        path: "components/site-header.tsx",
        find:
          "          <Link\n" +
          '            className="rounded-full bg-[#FF7F50] px-4 py-1.5 text-[#343434] transition-colors hover:bg-[#FF9771]"\n' +
          '            href="/dashboard"\n' +
          "          >\n" +
          "            Dashboard\n" +
          "          </Link>\n",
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
    workspace: [
      {
        path: "app/dashboard/page.tsx",
        find: '  ["/dashboard/workspace", "Workspace"],\n',
      },
    ],
    updates: [
      {
        path: "app/dashboard/page.tsx",
        find: '  ["/dashboard/updates", "Files and notifications"],\n',
      },
      {
        path: ".env.example",
        find:
          "# Optional operator-only SMTP over TLS (port 465). Leave blank for previews only.\n" +
          "HACKZERO_SMTP_HOST=\nHACKZERO_SMTP_USER=\nHACKZERO_SMTP_PASSWORD=\n" +
          "HACKZERO_SMTP_FROM=\nHACKZERO_SMTP_TO=\n",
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
    analytics: [
      {
        path: "app/dashboard/page.tsx",
        find: '  ["/dashboard/analytics", "Analytics"],\n',
      },
    ],
    maps: [
      {
        path: "app/dashboard/page.tsx",
        find: '  ["/dashboard/maps", "Maps"],\n',
      },
    ],
    tasks: [
      {
        path: "app/dashboard/page.tsx",
        find: '  ["/dashboard/tasks", "Tasks"],\n',
      },
    ],
    "file-tools": [
      {
        path: "app/dashboard/page.tsx",
        find: '  ["/dashboard/file-tools", "File tools"],\n',
      },
    ],
    dashboards: [
      {
        path: "app/dashboard/page.tsx",
        find: '  ["/dashboard/dashboards", "Role dashboards"],\n',
      },
    ],
    "system-settings": [
      {
        path: "app/dashboard/page.tsx",
        find: '  ["/dashboard/settings", "System settings"],\n',
      },
    ],
    "audit-logs": [
      {
        path: "app/dashboard/page.tsx",
        find: '  ["/dashboard/audit-logs", "Audit logs"],\n',
      },
    ],
    "support-tickets": [
      {
        path: "app/dashboard/page.tsx",
        find: '  ["/dashboard/support", "Support tickets"],\n',
      },
    ],
    billing: [
      {
        path: "app/dashboard/page.tsx",
        find: '  ["/dashboard/billing", "Billing & plans"],\n',
      },
      {
        path: ".env.example",
        find:
          "# Optional Stripe keys for billing. Leave blank for local demo billing.\n" +
          "STRIPE_SECRET_KEY=\nSTRIPE_WEBHOOK_SECRET=\n",
      },
    ],
  },
  django: {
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
        find:
          "          <a href=\"{% url 'dashboard' %}\">Dashboard</a>\n" +
          "          {% if user.is_authenticated %}\n" +
          '            <form method="post" action="{% url \'signout\' %}">\n' +
          "              {% csrf_token %}\n" +
          '              <button class="outline" type="submit">Sign out</button>\n' +
          "            </form>\n" +
          "          {% else %}\n" +
          '            <a class="button outline" href="{% url \'signin\' %}">Sign in</a>\n' +
          "          {% endif %}\n",
      },
      {
        path: "templates/home.html",
        find: '      <a class="button" href="{% url \'signin\' %}">Open workspace</a>\n',
      },
    ],
    workspace: [
      { path: "hackzero/settings/base.py", find: '    "workspace",\n' },
      {
        path: "hackzero/settings/base.py",
        find: '    "workspace.limits.UploadLimitMiddleware",\n',
      },
      {
        path: "hackzero/urls.py",
        find: '    path("dashboard/workspace/", include("workspace.urls")),\n',
      },
      {
        path: "hackzero/api_urls.py",
        find: '    "workspace.api_urls",\n',
      },
      {
        path: "templates/dashboard.html",
        find: '  <a class="button" href="{% url \'workspace:index\' %}">Projects, files and notifications</a>\n',
      },
    ],
    toolkit: [
      { path: "hackzero/settings/base.py", find: '    "toolkit",\n' },
      {
        path: "hackzero/urls.py",
        find: '    path("dashboard/tools/", include("toolkit.urls")),\n',
      },
      {
        path: "hackzero/api_urls.py",
        find: '    "toolkit.api_urls",\n',
      },
      {
        path: "templates/dashboard.html",
        find: '  <a class="button outline" href="{% url \'toolkit:index\' %}">Workspace tools</a>\n',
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
    dashboards: [
      { path: "hackzero/settings/base.py", find: '    "dashboards",\n' },
      {
        path: "hackzero/urls.py",
        find: '    path("dashboard/dashboards/", include("dashboards.urls")),\n',
      },
      {
        path: "hackzero/api_urls.py",
        find: '    "dashboards.api_urls",\n',
      },
      {
        path: "templates/dashboard.html",
        find: '  <a class="button" href="{% url \'dashboards:index\' %}">Role dashboards</a>\n',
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
        path: "templates/dashboard.html",
        find: '  <a class="button outline" href="{% url \'system_settings:index\' %}">System settings</a>\n',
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
        path: "templates/dashboard.html",
        find: '  {% if user.is_staff %}<a class="button outline" href="{% url \'audit_logs:index\' %}">Audit logs</a>{% endif %}\n',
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
    ],
    billing: [
      { path: "hackzero/settings/base.py", find: '    "billing",\n' },
      {
        path: "hackzero/urls.py",
        find: '    path("dashboard/billing/", include("billing.urls")),\n',
      },
      {
        path: "hackzero/api_urls.py",
        find: '    "billing.api_urls",\n',
      },
      {
        path: "templates/dashboard.html",
        find: '  <a class="button outline" href="{% url \'billing:index\' %}">Billing &amp; plans</a>\n',
      },
    ],
  },
  laravel: {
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
          "    require __DIR__.'/api_tokens_web.php';\n" +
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
        find: '            <a class="button" href="{{ route(\'login\') }}">Open workspace</a>\n',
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
    workspace: [
      {
        path: "resources/views/layouts/navigation.blade.php",
        find:
          "        @if (Route::has('workspace.index'))\n" +
          '            <a class="icon-button workspace-bell" href="{{ route(\'workspace.index\') }}#notifications" aria-label="Notifications">\n' +
          '                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0"/></svg>\n' +
          "            </a>\n" +
          "        @endif\n",
      },
      {
        path: "resources/views/layouts/sidebar.blade.php",
        find: "            ['workspace.index', 'Projects and files', 'workspace.*'],\n",
      },
      {
        path: "routes/web.php",
        find: "use App\\Http\\Controllers\\WorkspaceController;\n",
      },
      {
        path: "routes/web.php",
        find:
          "    Route::prefix('dashboard/workspace')->name('workspace.')->where(['id' => '[0-9]{1,18}'])->group(function (): void {\n" +
          "        Route::get('/', [WorkspaceController::class, 'index'])->name('index');\n" +
          "        Route::post('/projects', [WorkspaceController::class, 'createProject'])->name('projects.create');\n" +
          "        Route::get('/projects/{id}', [WorkspaceController::class, 'editProject'])->name('projects.edit');\n" +
          "        Route::put('/projects/{id}', [WorkspaceController::class, 'updateProject'])->name('projects.update');\n" +
          "        Route::delete('/projects/{id}', [WorkspaceController::class, 'deleteProject'])->name('projects.delete');\n" +
          "        Route::post('/files', [WorkspaceController::class, 'upload'])->name('files.upload');\n" +
          "        Route::get('/files/{id}', [WorkspaceController::class, 'download'])->name('files.download');\n" +
          "        Route::delete('/files/{id}', [WorkspaceController::class, 'deleteFile'])->name('files.delete');\n" +
          "        Route::post('/email', [WorkspaceController::class, 'email'])->middleware('throttle:8,1')->name('email');\n" +
          "        Route::post('/notifications/read', [WorkspaceController::class, 'markRead'])->name('notifications.read');\n" +
          "    });\n",
      },
      {
        path: "routes/api.php",
        find: "use App\\Http\\Controllers\\Api\\WorkspaceApiController;\n",
      },
      {
        path: "routes/api.php",
        find:
          "\n    // workspace\n" +
          "    Route::get('/workspace/projects', [WorkspaceApiController::class, 'projects']);\n" +
          "    Route::post('/workspace/projects', [WorkspaceApiController::class, 'createProject']);\n" +
          "    Route::delete('/workspace/projects/{id}', [WorkspaceApiController::class, 'deleteProject'])->whereNumber('id');\n" +
          "    Route::get('/workspace/notifications', [WorkspaceApiController::class, 'notifications']);\n" +
          "    Route::post('/workspace/notifications/read', [WorkspaceApiController::class, 'markRead']);\n",
      },
      {
        path: "resources/views/dashboard/index.blade.php",
        find: "        ['route' => 'workspace.index', 'tag' => 'Workspace', 'title' => 'Projects, files and notifications', 'description' => 'Manage your projects and their attachments.'],\n",
      },
      {
        path: "resources/views/dashboard/index.blade.php",
        find: "    if (Route::has('workspace.index')) {\n        $heroLinks[] = ['route' => 'workspace.index', 'label' => 'Open workspace'];\n    }\n",
      },
      {
        path: ".env.example",
        find:
          "# Optional staff-only delivery over implicit SMTP TLS on port 465.\n" +
          "HACKZERO_SMTP_HOST=\nHACKZERO_SMTP_USER=\nHACKZERO_SMTP_PASSWORD=\n" +
          "HACKZERO_SMTP_FROM=\nHACKZERO_SMTP_TO=\n",
      },
    ],
    toolkit: [
      {
        path: "resources/views/dashboard/operator.blade.php",
        find: "        ['route' => 'toolkit.index', 'tag' => 'Tools', 'title' => 'Workspace tools', 'description' => 'Open task and text utilities.'],\n",
      },
      {
        path: "resources/views/layouts/sidebar.blade.php",
        find: "            ['toolkit.index', 'Workspace tools', 'toolkit.*'],\n",
      },
      {
        path: "routes/web.php",
        find: "use App\\Http\\Controllers\\ToolkitController;\n",
      },
      {
        path: "routes/web.php",
        find:
          "    Route::prefix('dashboard/tools')->name('toolkit.')->where(['id' => '[0-9]{1,18}'])->group(function (): void {\n" +
          "        Route::get('/', [ToolkitController::class, 'index'])->name('index');\n" +
          "        Route::get('/tasks', [ToolkitController::class, 'taskList'])->name('tasks');\n" +
          "        Route::post('/tasks', [ToolkitController::class, 'createTask'])->name('tasks.create');\n" +
          "        Route::post('/tasks/{id}', [ToolkitController::class, 'taskAction'])->name('tasks.action');\n" +
          "        Route::match(['get', 'post'], '/text', [ToolkitController::class, 'text'])->name('text');\n" +
          "    });\n",
      },
      {
        path: "routes/api.php",
        find: "use App\\Http\\Controllers\\Api\\ToolkitApiController;\n",
      },
      {
        path: "routes/api.php",
        find:
          "\n    // toolkit\n" +
          "    Route::get('/toolkit/tasks', [ToolkitApiController::class, 'tasks']);\n" +
          "    Route::post('/toolkit/tasks', [ToolkitApiController::class, 'createTask']);\n" +
          "    Route::patch('/toolkit/tasks/{id}', [ToolkitApiController::class, 'updateTask'])->whereNumber('id');\n" +
          "    Route::delete('/toolkit/tasks/{id}', [ToolkitApiController::class, 'deleteTask'])->whereNumber('id');\n" +
          "    Route::post('/toolkit/text/inspect', [ToolkitApiController::class, 'inspectText']);\n",
      },
      {
        path: "resources/views/dashboard/index.blade.php",
        find: "        ['route' => 'toolkit.index', 'tag' => 'Toolkit', 'title' => 'Workspace tools', 'description' => 'Track tasks and inspect text.'],\n",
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
    dashboards: [
      {
        path: "resources/views/dashboard/operator.blade.php",
        find: "        ['route' => 'dashboards.index', 'tag' => 'Dashboards', 'title' => 'Role dashboards', 'description' => 'Review role-based activity.'],\n",
      },
      {
        path: "resources/views/layouts/sidebar.blade.php",
        find: "            ['dashboards.index', 'Role dashboards'],\n",
      },
      {
        path: "routes/web.php",
        find: "use App\\Http\\Controllers\\RoleDashboardsController;\n",
      },
      {
        path: "routes/web.php",
        find: "    Route::get('/dashboard/dashboards', [RoleDashboardsController::class, 'index'])->name('dashboards.index');\n",
      },
      {
        path: "routes/api.php",
        find: "use App\\Http\\Controllers\\Api\\DashboardsApiController;\n",
      },
      {
        path: "routes/api.php",
        find:
          "\n    // dashboards\n" +
          "    Route::get('/dashboards/user', [DashboardsApiController::class, 'user']);\n" +
          "    Route::get('/dashboards/admin', [DashboardsApiController::class, 'admin']);\n",
      },
      {
        path: "resources/views/dashboard/index.blade.php",
        find: "        ['route' => 'dashboards.index', 'title' => 'Role dashboards', 'description' => 'Review your workspace activity.', 'icon' => 'M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z'],\n",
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
          "    Route::post('/dashboard/settings', [SystemSettingsController::class, 'update'])->name('settings.update');\n",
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
          "                <a href=\"{{ route('support.index') }}\">Help</a>\n" +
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
          "    Route::post('/dashboard/support/{id}', [SupportTicketsController::class, 'update'])->whereNumber('id')->name('support.update');\n",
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
    billing: [
      {
        path: "resources/views/dashboard/operator.blade.php",
        find: "        ['route' => 'billing.index', 'tag' => 'Account', 'title' => 'Billing & plans', 'description' => 'Review plans and invoices.'],\n",
      },
      {
        path: "resources/views/layouts/sidebar.blade.php",
        find: "            ['billing.index', 'Billing & plans'],\n",
      },
      {
        path: "routes/web.php",
        find: "use App\\Http\\Controllers\\BillingController;\n",
      },
      {
        path: "routes/web.php",
        find: "    Route::match(['get', 'post'], '/dashboard/billing', [BillingController::class, 'index'])->name('billing.index');\n",
      },
      {
        path: "routes/api.php",
        find: "use App\\Http\\Controllers\\Api\\BillingApiController;\n",
      },
      {
        path: "routes/api.php",
        find:
          "\n    // billing\n" +
          "    Route::get('/billing/plans', [BillingApiController::class, 'plans']);\n" +
          "    Route::get('/billing/subscription', [BillingApiController::class, 'subscription']);\n" +
          "    Route::post('/billing/subscription', [BillingApiController::class, 'subscribe']);\n" +
          "    Route::get('/billing/invoices', [BillingApiController::class, 'invoices']);\n" +
          "    Route::get('/billing/invoices/{id}', [BillingApiController::class, 'showInvoice']);\n",
      },
      {
        path: "resources/views/dashboard/index.blade.php",
        find: "        ['route' => 'billing.index', 'title' => 'Billing & plans', 'description' => 'View your existing plans and invoices.', 'icon' => 'M3 7h18v11H3zM3 10h18M7 14h3'],\n",
      },
      {
        path: "config/hackzero.php",
        find:
          "    'billing' => [\n" +
          "        'stripe_secret' => env('STRIPE_SECRET_KEY'),\n" +
          "        'stripe_webhook_secret' => env('STRIPE_WEBHOOK_SECRET'),\n" +
          "    ],\n",
      },
      {
        path: ".env.example",
        find: "STRIPE_SECRET_KEY=\nSTRIPE_WEBHOOK_SECRET=\n",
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
    dashboards: [
      {
        path: "lib/screens/home_screen.dart",
        find: "import 'dashboards_screen.dart';\n",
      },
      {
        path: "lib/screens/home_screen.dart",
        find: "      ('Role Dashboards', (_) => DashboardsScreen(client: widget.client)),\n",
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
    workspace: [
      {
        path: "lib/screens/home_screen.dart",
        find: "import 'workspace_screen.dart';\n",
      },
      {
        path: "lib/screens/home_screen.dart",
        find: "      ('Workspace', (_) => WorkspaceScreen(client: widget.client)),\n",
      },
    ],
    toolkit: [
      {
        path: "lib/screens/home_screen.dart",
        find: "import 'toolkit_screen.dart';\n",
      },
      {
        path: "lib/screens/home_screen.dart",
        find: "      ('Toolkit', (_) => ToolkitScreen(client: widget.client)),\n",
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
    billing: [
      {
        path: "lib/screens/home_screen.dart",
        find: "import 'billing_screen.dart';\n",
      },
      {
        path: "lib/screens/home_screen.dart",
        find: "      ('Billing', (_) => BillingScreen(client: widget.client)),\n",
      },
    ],
  },
};
