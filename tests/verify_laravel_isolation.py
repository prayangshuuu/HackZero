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
    "app/Http/Controllers/AiController.php",
    "app/Http/Controllers/Api/AiApiController.php",
    "app/Models/AiConfig.php",
    "app/Models/AiDocument.php",
    "app/Services/AiRagService.php",
    "database/migrations/2026_01_01_000007_create_ai_rag_tables.php",
    "resources/views/ai",
    "tests/AiRagTest.php",
)
HOOKS = (
    "routes/web.php",
    "routes/api.php",
    "resources/views/dashboard/index.blade.php",
    "resources/views/layouts/sidebar.blade.php",
    "config/hackzero.php",
    ".env.example",
    "features.json",
)
ABSENCE_TEST = "tests/ChatAbsentTest.php"
RESIDUAL = re.compile(
    r"AiController|AiApiController|AiRagService|ai\.index|AI_API_", re.I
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
    chat = next(item for item in manifest["features"] if item["id"] == "ai")
    assert chat["removable"] and tuple(chat["ownedPaths"]) == CHAT
    assert not chat["packages"]
    assert not [item for item in manifest["features"] if "ai" in item["requires"]]
    manifest["features"].remove(chat)
    for owned in CHAT:
        target = app / owned
        if target.is_dir():
            shutil.rmtree(target)
        else:
            target.unlink()

    cut(
        app / "routes/web.php",
        "use App\\Http\\Controllers\\AiController;\n",
        "    Route::match(['get', 'post'], '/dashboard/ai', [AiController::class, 'index'])->name('ai.index');\n",
    )
    cut(
        app / "routes/api.php",
        "use App\\Http\\Controllers\\Api\\AiApiController;\n",
        "\n    // ai\n"
        "    Route::get('/ai/config', [AiApiController::class, 'config']);\n"
        "    Route::put('/ai/config', [AiApiController::class, 'updateConfig']);\n"
        "    Route::get('/ai/documents', [AiApiController::class, 'documents']);\n"
        "    Route::post('/ai/documents', [AiApiController::class, 'storeDocument']);\n"
        "    Route::delete('/ai/documents/{id}', [AiApiController::class, 'deleteDocument']);\n"
        "    Route::post('/ai/query', [AiApiController::class, 'query']);\n",
    )
    cut(
        app / "resources/views/dashboard/index.blade.php",
        "        ['route' => 'ai.index', 'tag' => 'AI', 'title' => 'AI RAG & provider', "
        "'description' => 'Ask questions and browse the document tools.'],\n",
    )
    cut(
        app / "resources/views/layouts/sidebar.blade.php",
        "            ['ai.index', 'AI RAG & provider'],\n",
    )
    cut(
        app / "config/hackzero.php",
        "    'ai' => [\n"
        "        'url' => env('AI_API_URL'),\n"
        "        'key' => env('AI_API_KEY', env('OPENAI_API_KEY')),\n"
        "        'model' => env('AI_MODEL', env('HACKZERO_OPENAI_MODEL', 'local-rag')),\n"
        "    ],\n",
    )
    cut(
        app / ".env.example",
        "# Optional staff-only OpenAI replies. Local chat guidance needs neither value.\n"
        "AI_API_URL=\n"
        "AI_API_KEY=\n"
        "AI_MODEL=\n",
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
        str(ROOT / "tests/fixtures/laravel_retained_ticket.php"),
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

        print("Verifying restored chat and retained Laravel support ticket", flush=True)
        (app / ABSENCE_TEST).unlink()
        for path in (*CHAT, *HOOKS):
            src = source / path
            dst = app / path
            if src.is_dir():
                shutil.copytree(src, dst, dirs_exist_ok=True)
            else:
                dst.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(src, dst)
        validate(json.loads((app / "features.json").read_text()), app, "laravel")
        verify(app, first=False)


if __name__ == "__main__":
    main()
