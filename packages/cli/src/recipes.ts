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
