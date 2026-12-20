"""Verify the standalone Django starter before and after restoring optional chat."""

import json
import os
import secrets
import shutil
import subprocess
import tempfile
from pathlib import Path

from feature_registry import ROOT, validate

STACK = "stacks/django/"
CHAT = (
    "ai",
    "templates/ai",
)
HOOKS = (
    "hackzero/settings/base.py",
    "hackzero/urls.py",
    "hackzero/api_urls.py",
    "templates/dashboard.html",
    "features.json",
)
ABSENCE_TEST = "hackzero/test_chat_absent.py"


def export_index(destination, stack=STACK):
    entries = subprocess.check_output(
        ["git", "ls-files", "-z", "--stage", "--", stack], cwd=ROOT
    )
    for entry in entries.rstrip(b"\0").split(b"\0"):
        attributes, path_bytes = entry.split(b"\t", 1)
        mode, _, stage = attributes.split()
        path = os.fsdecode(path_bytes)
        relative = Path(path).relative_to(stack)
        if (
            mode not in {b"100644", b"100755"}
            or stage != b"0"
            or ".." in relative.parts
        ):
            raise ValueError(f"Expected a regular staged file: {path}")
        target = destination / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(
            subprocess.check_output(["git", "show", f":{path}"], cwd=ROOT)
        )


def remove_chat(app):
    path = app / "features.json"
    manifest = json.loads(path.read_text())
    chat = next(
        feature for feature in manifest["features"] if feature["id"] == "ai"
    )
    assert chat["removable"] and tuple(chat["ownedPaths"]) == CHAT
    assert not chat["packages"]
    manifest["features"].remove(chat)
    for owned in CHAT:
        target = app / owned
        if target.is_dir():
            shutil.rmtree(target)
        else:
            target.unlink()
    settings_path = app / HOOKS[0]
    settings_text = settings_path.read_text()
    assert '    "ai",\n' in settings_text
    settings_path.write_text(settings_text.replace('    "ai",\n', ""))
    urlconf = app / HOOKS[1]
    urlconf_text = urlconf.read_text()
    assert '    path("dashboard/ai/", include("ai.urls")),\n' in urlconf_text
    urlconf.write_text(
        urlconf_text.replace('    path("dashboard/ai/", include("ai.urls")),\n', "")
    )
    api_urls = app / HOOKS[2]
    api_urls.write_text(
        api_urls.read_text().replace('    "ai.api_urls",\n', "")
    )
    navigation = app / HOOKS[3]
    link = '  <a class="button outline" href="{% url \'ai:index\' %}">AI RAG &amp; provider</a>\n'
    html = navigation.read_text()
    assert link in html
    navigation.write_text(html.replace(link, ""))
    path.write_text(json.dumps(manifest, indent=2) + "\n")
    validate(manifest, app, "django")


def verify(app, *, first):
    safe_env = {
        key: value
        for key, value in os.environ.items()
        if key not in {"OPENAI_API_KEY", "VIRTUAL_ENV", "PYTHONPATH", "UV_PROJECT"}
        and not key.startswith(("DJANGO_", "UV_PROJECT_ENVIRONMENT"))
    }
    safe_env["UV_PROJECT_ENVIRONMENT"] = str(app / ".venv")
    safe_env["UV_PYTHON"] = "3.12"

    def run(*command, **extra_env):
        subprocess.run(("uv", *command), cwd=app, env=safe_env | extra_env, check=True)

    def manage(*arguments, **extra_env):
        run("run", "--locked", "python", "manage.py", *arguments, **extra_env)

    run("sync", "--locked")
    run("run", "--locked", "ruff", "check", ".")
    run("run", "--locked", "ruff", "format", "--check", ".")
    manage("check")
    manage(
        "check",
        "--deploy",
        "--settings=hackzero.settings.production",
        "--fail-level",
        "WARNING",
        DJANGO_ALLOWED_HOSTS="localhost",
        DJANGO_HSTS_INCLUDE_SUBDOMAINS="1",
        DJANGO_HSTS_PRELOAD="1",
        DJANGO_SECRET_KEY=secrets.token_urlsafe(48),
    )
    manage("makemigrations", "--check", "--dry-run")
    manage("migrate", "--noinput")
    manage("collectstatic", "--noinput")
    manage("test")
    run("run", "--locked", "pip-audit")

    setup = (
        "from django.contrib.auth import get_user_model; "
        "from support_tickets.models import SupportTicket; "
    )
    if first:
        manage(
            "shell",
            "-c",
            setup + "SupportTicket.objects.create("
            "requester=get_user_model().objects.create_user(username='isolation-test'), "
            "subject='Retained ticket', description='Fictional isolation record.')",
        )
    else:
        manage(
            "shell",
            "-c",
            setup + "assert SupportTicket.objects.filter("
            "requester__username='isolation-test', subject='Retained ticket').count() == 1",
        )


def main():
    with tempfile.TemporaryDirectory(prefix="hackzero-django-isolation-") as directory:
        source = Path(directory) / "source"
        app = Path(directory) / "standalone"
        export_index(source)
        shutil.copytree(source, app)
        assert not (app / ".git").exists()

        print("Verifying the standalone Django starter without chat", flush=True)
        remove_chat(app)
        shutil.copyfile(
            ROOT / "tests/fixtures/django_chat_absent.py", app / ABSENCE_TEST
        )
        verify(app, first=True)

        print("Verifying restored chat and retained Django support ticket", flush=True)
        (app / ABSENCE_TEST).unlink()
        for path in (*CHAT, *HOOKS):
            src = source / path
            dst = app / path
            if src.is_dir():
                shutil.copytree(src, dst, dirs_exist_ok=True)
            else:
                dst.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(src, dst)
        validate(json.loads((app / "features.json").read_text()), app, "django")
        verify(app, first=False)


if __name__ == "__main__":
    main()
