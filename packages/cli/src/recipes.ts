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
          '            className="text-emerald-300 hover:text-emerald-200"\n' +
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
    "ai-chat": [
      {
        path: "app/dashboard/page.tsx",
        find: '  ["/dashboard/chat", "Workspace chat"],\n',
      },
      {
        path: ".env.example",
        find:
          "# Optional operator-only OpenAI chat. Both settings are needed to enable it.\n" +
          "OPENAI_API_KEY=\nHACKZERO_OPENAI_MODEL=\n",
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
        // The toolkit, which also includes URLs, is always removed first.
        path: "hackzero/urls.py",
        find: "from django.urls import include, path\n",
        replace: "from django.urls import path\n",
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
        path: "templates/dashboard.html",
        find: '  <a class="button outline" href="{% url \'toolkit:index\' %}">Workspace tools</a>\n',
      },
    ],
    "ai-chat": [
      {
        path: "toolkit/urls.py",
        find: "from . import chat, views\n",
        replace: "from . import views\n",
      },
      {
        path: "toolkit/urls.py",
        find: '    path("chat/", chat.chat, name="chat"),\n',
      },
      {
        path: "templates/toolkit/index.html",
        find: '  <a class="button outline" href="{% url \'toolkit:chat\' %}">Workspace chat</a>\n',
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
          "    Route::post('/demo', [SessionController::class, 'demo'])->middleware('throttle:8,1')->name('demo');\n" +
          "});\n" +
          "\nRoute::middleware('auth')->group(function (): void {\n" +
          "    Route::post('/sign-out', [SessionController::class, 'destroy'])->name('logout');\n" +
          "    Route::get('/dashboard', [DashboardController::class, 'index'])->name('dashboard');\n" +
          "    Route::get('/dashboard/operator', [DashboardController::class, 'operator'])->name('operator');\n" +
          "});\n",
      },
      {
        path: "bootstrap/app.php",
        find: "        commands: __DIR__.'/../routes/console.php',\n",
      },
      {
        path: "resources/views/layouts/app.blade.php",
        find:
          "            <a href=\"{{ route('dashboard') }}\">Dashboard</a>\n" +
          "            @auth\n" +
          '                <form method="post" action="{{ route(\'logout\') }}">\n' +
          "                    @csrf\n" +
          '                    <button class="outline" type="submit">Sign out</button>\n' +
          "                </form>\n" +
          "            @else\n" +
          '                <a class="button outline" href="{{ route(\'login\') }}">Sign in</a>\n' +
          "            @endauth\n",
      },
      {
        path: "resources/views/home.blade.php",
        find: '            <a class="button" href="{{ route(\'login\') }}">Open workspace</a>\n',
      },
      {
        path: "config/hackzero.php",
        find: "    'demo' => env('HACKZERO_DEMO', env('APP_ENV') === 'local'),\n",
      },
      { path: ".env.example", find: "HACKZERO_DEMO=true\n" },
    ],
    workspace: [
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
        path: "resources/views/dashboard/index.blade.php",
        find: '    <a class="button" href="{{ route(\'workspace.index\') }}">Projects, files and notifications</a>\n',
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
        path: "resources/views/dashboard/index.blade.php",
        find: '    <a class="button outline" href="{{ route(\'toolkit.index\') }}">Workspace tools</a>\n',
      },
    ],
    "ai-chat": [
      {
        path: "routes/web.php",
        find: "use App\\Http\\Controllers\\ChatController;\n",
      },
      {
        path: "routes/web.php",
        find: "        Route::match(['get', 'post'], '/chat', ChatController::class)->middleware('throttle:20,1')->name('chat');\n",
      },
      {
        path: "resources/views/toolkit/index.blade.php",
        find: '    <a class="button outline" href="{{ route(\'toolkit.chat\') }}">Workspace chat</a>\n',
      },
      {
        path: "config/hackzero.php",
        find:
          "    'openai' => [\n" +
          "        'key' => env('OPENAI_API_KEY'),\n" +
          "        'model' => env('HACKZERO_OPENAI_MODEL'),\n" +
          "    ],\n",
      },
      {
        path: ".env.example",
        find:
          "# Optional staff-only OpenAI replies. Local chat guidance needs neither value.\n" +
          "OPENAI_API_KEY=\nHACKZERO_OPENAI_MODEL=\n",
      },
    ],
  },
};
