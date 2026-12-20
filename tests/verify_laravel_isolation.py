"""Verify the standalone Laravel starter before and after restoring optional chat."""

import json
import os
import re
import shutil
import subprocess
import tempfile
from pathlib import Path

from feature_registry import ROOT, validate
from verify_django_isolation import export_index

STACK = "stacks/laravel/"
CHAT = (
    "app/Http/Controllers/ChatController.php",
    "app/Http/Controllers/Api/ChatApiController.php",
    "app/Toolkit/OpenAiReplies.php",
    "resources/views/toolkit/chat.blade.php",
    "tests/ChatTest.php",
)
HOOKS = (
    "routes/web.php",
    "routes/api.php",
    "resources/views/toolkit/index.blade.php",
    "config/hackzero.php",
    ".env.example",
    "features.json",
)
ABSENCE_TEST = "tests/ChatAbsentTest.php"
RESIDUAL = re.compile(
    r"ChatController|OpenAiReplies|toolkit\.chat|toolkit/chat|OPENAI|openai", re.I
)


def cut(path, *fragments, replacement=""):
    text = path.read_text()
    for fragment in fragments:
        if text.count(fragment) != 1:
            raise AssertionError(f"Expected one integration point in {path.name}")
        text = text.replace(fragment, replacement)
    path.write_text(text)


def remove_chat(app):
    path = app / "features.json"
    manifest = json.loads(path.read_text())
    chat = next(item for item in manifest["features"] if item["id"] == "ai-chat")
    assert chat["removable"] and tuple(chat["ownedPaths"]) == CHAT
    assert not chat["packages"]
    assert not [item for item in manifest["features"] if "ai-chat" in item["requires"]]
    manifest["features"].remove(chat)
    for owned in CHAT:
        (app / owned).unlink()

    cut(
        app / "routes/web.php",
        "use App\\Http\\Controllers\\ChatController;\n",
        "        Route::match(['get', 'post'], '/chat', ChatController::class)"
        "->middleware('throttle:20,1')->name('chat');\n",
    )
    cut(
        app / "routes/api.php",
        "use App\\Http\\Controllers\\Api\\ChatApiController;\n",
        "\n    // ai-chat\n"
        "    Route::get('/chat/messages', [ChatApiController::class, 'index']);\n"
        "    Route::post('/chat/messages', [ChatApiController::class, 'store']);\n",
    )
    cut(
        app / "resources/views/toolkit/index.blade.php",
        '    <a class="button outline" href="{{ route(\'toolkit.chat\') }}">'
        "Workspace chat</a>\n",
    )
    cut(
        app / "config/hackzero.php",
        "    'openai' => [\n"
        "        'key' => env('OPENAI_API_KEY'),\n"
        "        'model' => env('HACKZERO_OPENAI_MODEL'),\n"
        "    ],\n",
    )
    cut(
        app / ".env.example",
        "# Optional staff-only OpenAI replies. Local chat guidance needs neither value.\n"
        "OPENAI_API_KEY=\n"
        "HACKZERO_OPENAI_MODEL=\n",
    )
    path.write_text(json.dumps(manifest, indent=2) + "\n")
    validate(manifest, app, "laravel")

    residual = [
        str(file.relative_to(app))
        for file in app.rglob("*")
        if file.is_file()
        and file.suffix in {".php", ".json", ".example", ".css"}
        and "vendor" not in file.relative_to(app).parts
        and RESIDUAL.search(file.read_text(errors="replace"))
    ]
    if residual:
        raise AssertionError(f"Residual chat references: {sorted(residual)}")


def verify(app, *, first):
    environment = {
        key: value
        for key, value in os.environ.items()
        if not key.startswith(("APP_", "DB_", "SESSION_", "CACHE_", "HACKZERO_"))
        and key not in {"OPENAI_API_KEY", "MAIL_MAILER"}
    }
    database = app / "database/database.sqlite"

    def run(*command, **extra):
        subprocess.run(command, cwd=app, env=environment | extra, check=True)

    run("composer", "validate")
    run("composer", "install", "--no-interaction", "--prefer-dist")
    run("composer", "lint")
    run("composer", "test")
    key = subprocess.check_output(
        ["php", "artisan", "key:generate", "--show"], cwd=app, env=environment, text=True
    ).strip()
    runtime = {
        "APP_ENV": "production",
        "APP_KEY": key,
        "DB_CONNECTION": "sqlite",
        "DB_DATABASE": str(database),
    }
    database.touch()
    run("php", "artisan", "migrate", "--force", **runtime)
    run("php", "artisan", "route:list", **runtime)
    run("php", "artisan", "config:cache", **runtime)
    run("php", "artisan", "config:clear", **runtime)
    run("composer", "audit", "--locked")
    run(
        "php",
        str(ROOT / "tests/fixtures/laravel_retained_project.php"),
        str(app),
        "create" if first else "check",
        **runtime,
    )


def main():
    with tempfile.TemporaryDirectory(prefix="hackzero-laravel-isolation-") as directory:
        source = Path(directory) / "source"
        app = Path(directory) / "standalone"
        export_index(source, STACK)
        shutil.copytree(source, app)
        assert not (app / ".git").exists()

        print("Verifying the standalone Laravel starter without chat", flush=True)
        remove_chat(app)
        shutil.copyfile(ROOT / "tests/fixtures/laravel_chat_absent.php", app / ABSENCE_TEST)
        verify(app, first=True)

        print("Verifying restored chat and retained Laravel project data", flush=True)
        (app / ABSENCE_TEST).unlink()
        for path in (*CHAT, *HOOKS):
            (app / path).parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(source / path, app / path)
        validate(json.loads((app / "features.json").read_text()), app, "laravel")
        verify(app, first=False)


if __name__ == "__main__":
    main()
