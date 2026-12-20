# HackZero: Django and Python

A standalone Django 5.2 LTS starter that you extend with HackZero starter kits. It runs locally without provider credentials.

## Requirements

Python 3.12-3.14 and uv.

## Run locally

```sh
uv sync --locked
uv run --locked python manage.py migrate
uv run --locked python manage.py runserver
```

Open `http://127.0.0.1:8000`. Run `migrate` again after installing a kit.

## Starter kits

The app starts blank: a styled layout, a landing page and `/health`. Add what you need from inside the project:

```sh
npx hackzero list                # installed and available kits
npx hackzero install auth        # accounts and the signed-in area
npx hackzero uninstall <kit>     # remove a kit again
```

Kits come from the CLI version that created the project, so use the same version to install or uninstall. Installing a kit also installs the kits it needs, and the CLI refuses to overwrite files you have changed. `features.json` lists the installed kits with their routes, environment variable names and requirements, and `.env.example` gains their settings. The bundled Supertrack skill (`/supertrack` in Claude Code or `$supertrack` in Codex) can audit the installed kits.

## Checks

```sh
uv run --locked ruff check .
uv run --locked ruff format --check .
uv run --locked python manage.py check
uv run --locked python manage.py makemigrations --check --dry-run
uv run --locked python manage.py test
uv run --locked python manage.py collectstatic --noinput
uv run --locked pip-audit
```

## Deploy

Serve `hackzero.wsgi:application` behind HTTPS with `DJANGO_SETTINGS_MODULE=hackzero.settings.production`. Set `DJANGO_SECRET_KEY` (at least 50 characters), `DJANGO_ALLOWED_HOSTS`, and the PostgreSQL settings `DJANGO_DB_HOST`, `DJANGO_DB_PORT`, `DJANGO_DB_NAME`, `DJANGO_DB_USER` and `DJANGO_DB_PASSWORD`. Run migrations before serving requests. Installed kits list their settings under `environmentNames` in `features.json`.
