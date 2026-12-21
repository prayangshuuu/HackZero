"""End-to-end CLI gate: create a blank app, install every starter kit, uninstall
them and install them again, and prove each state is standalone, deployable and
data-safe.

Usage: python tests/verify_cli_e2e.py [--prebuilt] [typescript|django|laravel|flutter ...]

--prebuilt skips installing, bundling and building the CLI, for parallel runs.
"""

import json
import os
import secrets
import sqlite3
import subprocess
import sys
import tempfile
from pathlib import Path

from feature_registry import ROOT, validate

CLI = ROOT / "packages/cli"
STACKS = ("typescript", "django", "laravel", "flutter")
SKILL = (ROOT / "skills/supertrack/SKILL.md").read_bytes()
SCHEMA = (ROOT / "schemas/feature.schema.json").read_bytes()
SKILL_COPIES = (
    "skills/supertrack/SKILL.md",
    ".agents/skills/supertrack/SKILL.md",
    ".claude/skills/supertrack/SKILL.md",
)
PRIVATE_PREFIXES = ("APP_", "DB_", "DJANGO_", "HACKZERO_", "OPENAI_", "SESSION_", "UV_PROJECT")


def clean_environment(**extra):
    environment = {
        key: value
        for key, value in os.environ.items()
        if not key.startswith(PRIVATE_PREFIXES) and key not in {"VIRTUAL_ENV", "VERCEL"}
    }
    return environment | extra


def run(command, cwd, **extra):
    print(f"$ {' '.join(map(str, command))}  [{Path(cwd).name}]", flush=True)
    subprocess.run(command, cwd=cwd, env=clean_environment(**extra), check=True)


def output(command, cwd, **extra):
    return subprocess.check_output(command, cwd=cwd, env=clean_environment(**extra), text=True)


def cli(*arguments, cwd):
    run(["node", str(CLI / "dist/cli.js"), *map(str, arguments)], cwd)


def template_paths(stack):
    archive = json.loads((CLI / f"templates/{stack}.json").read_text())
    return {entry["path"] for entry in archive["files"]}


def manifest(project):
    return json.loads((project / "features.json").read_text())


def check_contract(project, stack):
    """Supertrack wiring and the feature registry contract of a generated project."""
    for copy in SKILL_COPIES:
        assert (project / copy).read_bytes() == SKILL, f"{copy} differs from the canonical skill"
    assert (project / "schemas/feature.schema.json").read_bytes() == SCHEMA
    assert "skills/supertrack/SKILL.md" in (project / "AGENTS.md").read_text()
    assert not (project / ".git").exists() or (project / ".gitignore").is_file()
    validate(manifest(project), project, stack)


def same_files(project, reference, paths):
    for path in sorted(paths):
        expected = reference / path
        actual = project / path
        assert actual.is_file(), f"{path} is missing"
        assert actual.read_bytes() == expected.read_bytes(), f"{path} differs"


def typescript_gates(project):
    assert json.loads((project / "vercel.json").read_text())
    run(["npm", "ci", "--no-audit", "--no-fund"], project)
    for script in ("lint", "format:check", "typecheck", "build"):
        run(["npm", "run", script], project)
    # Vercel mode exercises the hosted session and scratch database configuration.
    run(["npm", "test"], project, HACKZERO_TEST_VERCEL="1")
    run(["npm", "audit"], project)


def django_gates(project):
    uv = {"UV_PROJECT_ENVIRONMENT": str(project / ".venv"), "UV_PYTHON": "3.12"}

    def manage(*arguments, **extra):
        run(["uv", "run", "--locked", "python", "manage.py", *arguments], project, **uv, **extra)

    run(["uv", "sync", "--locked"], project, **uv)
    run(["uv", "run", "--locked", "ruff", "check", "."], project, **uv)
    run(["uv", "run", "--locked", "ruff", "format", "--check", "."], project, **uv)
    manage("check")
    manage(
        "check",
        "--deploy",
        "--settings=hackzero.settings.production",
        "--fail-level",
        "WARNING",
        DJANGO_ALLOWED_HOSTS="example.test",
        DJANGO_HSTS_INCLUDE_SUBDOMAINS="1",
        DJANGO_HSTS_PRELOAD="1",
        DJANGO_SECRET_KEY=secrets.token_urlsafe(48),
    )
    manage("makemigrations", "--check", "--dry-run")
    manage("migrate", "--noinput")
    manage("test")
    manage("collectstatic", "--noinput")
    run(["uv", "run", "--locked", "pip-audit"], project, **uv)


def laravel_runtime(project):
    key = output(["php", "artisan", "key:generate", "--show"], project).strip()
    database = project / "database/database.sqlite"
    database.touch()
    return {
        "APP_ENV": "production",
        "APP_KEY": key,
        "DB_CONNECTION": "sqlite",
        "DB_DATABASE": str(database),
    }


def laravel_gates(project):
    run(["composer", "validate"], project)
    run(["composer", "install", "--no-interaction", "--prefer-dist"], project)
    run(["composer", "lint"], project)
    run(["composer", "test"], project)
    runtime = laravel_runtime(project)
    run(["php", "artisan", "migrate", "--force"], project, **runtime)
    run(["php", "artisan", "route:list"], project, **runtime)
    run(["php", "artisan", "config:cache"], project, **runtime)
    run(["php", "artisan", "config:clear"], project, **runtime)
    run(["composer", "audit", "--locked"], project)


def flutter_gates(project):
    run(["flutter", "pub", "get"], project)
    run(["flutter", "analyze"], project)
    run(["flutter", "test"], project)


GATES = {
    "typescript": typescript_gates,
    "django": django_gates,
    "laravel": laravel_gates,
    "flutter": flutter_gates,
}


def seed(project, stack):
    """Store fictional records that must survive feature removal and restoration."""
    if stack == "django":
        run(
            [
                "uv", "run", "--locked", "python", "manage.py", "shell", "-c",
                "from django.contrib.auth import get_user_model; "
                "from support_tickets.models import SupportTicket; "
                "owner = get_user_model().objects.create_user(username='e2e-owner'); "
                "SupportTicket.objects.create(requester=owner, subject='Retained ticket', "
                "description='A fictional ticket for the end-to-end gate.')",
            ],
            project,
            UV_PROJECT_ENVIRONMENT=str(project / ".venv"),
        )
    elif stack == "laravel":
        fixture = ROOT / "tests/fixtures/laravel_retained_ticket.php"
        run(["php", str(fixture), str(project), "create"], project, **laravel_runtime(project))


def assert_seeded(project, stack):
    if stack == "django":
        with sqlite3.connect(project / "db.sqlite3") as connection:
            count = connection.execute(
                "SELECT COUNT(*) FROM support_tickets_supportticket "
                "WHERE subject = ?", ("Retained ticket",),
            ).fetchone()[0]
            assert count == 1, "support_tickets lost its record"
    elif stack == "laravel":
        fixture = ROOT / "tests/fixtures/laravel_retained_ticket.php"
        run(["php", str(fixture), str(project), "check"], project, **laravel_runtime(project))


def retained(stack, path):
    if stack == "django":
        return "/migrations/" in f"/{path}" and path.endswith(".py")
    return stack == "laravel" and path.startswith("database/migrations/")


def tree(project):
    return {str(path.relative_to(project)) for path in project.rglob("*") if path.is_file()}


def install_all(app, reference, kits, full_paths, stack, work):
    print(f"\n=== {stack}: install {', '.join(kits)}", flush=True)
    cli("install", *kits, "--dir", app, cwd=work)
    same_files(app, reference, full_paths - {"package.json", "package-lock.json"})
    check_contract(app, stack)
    GATES[stack](app)


def verify_stack(stack, work):
    print(f"\n=== {stack}: blank app", flush=True)
    cli("new", "app", "--stack", stack, cwd=work)
    cli("new", "blank", "--stack", stack, cwd=work)
    app, blank, reference = work / "app", work / "blank", work / "reference"
    full_paths = template_paths(stack)
    kits = [entry["id"] for entry in json.loads(
        (ROOT / "stacks" / stack / "features.json").read_text()
    )["features"] if entry["removable"]]
    # The public new command always creates a blank app. Use the internal
    # generator for an independent full template to compare with installation.
    run([
        "node", "--input-type=module", "-e",
        "const { generate } = await import(process.argv[1]); "
        "await generate({ stack: process.argv[2], target: 'reference', "
        "features: { exclude: [] } });",
        (CLI / "dist/generate.js").as_uri(), stack,
    ], work)
    assert not [f for f in manifest(app)["features"] if f["removable"]], "the new app is not blank"
    blank_paths = tree(blank)
    check_contract(app, stack)
    check_contract(reference, stack)
    GATES[stack](app)

    install_all(app, reference, kits, full_paths, stack, work)
    seed(app, stack)

    print(f"\n=== {stack}: uninstall {', '.join(kits)}", flush=True)
    cli("uninstall", *kits, "--dir", app, cwd=work)
    same_files(app, blank, blank_paths)
    for path in full_paths - blank_paths:
        assert (app / path).exists() == retained(stack, path), f"unexpected state for {path}"
    check_contract(app, stack)
    GATES[stack](app)
    assert_seeded(app, stack)

    install_all(app, reference, kits, full_paths, stack, work)
    assert_seeded(app, stack)


def main():
    arguments = sys.argv[1:]
    prebuilt = "--prebuilt" in arguments
    stacks = [item for item in arguments if item != "--prebuilt"] or list(STACKS)
    unknown = set(stacks) - set(STACKS)
    if unknown:
        sys.exit(f"Unknown stacks: {', '.join(sorted(unknown))}")
    if not prebuilt:
        run(["npm", "ci", "--no-audit", "--no-fund"], CLI)
        run(["npm", "run", "bundle"], CLI)
        run(["npm", "run", "build"], CLI)
    for stack in stacks:
        with tempfile.TemporaryDirectory(prefix=f"hackzero-e2e-{stack}-") as directory:
            verify_stack(stack, Path(directory))
    print(f"\nEnd-to-end verification passed for {', '.join(stacks)}", flush=True)


if __name__ == "__main__":
    main()
