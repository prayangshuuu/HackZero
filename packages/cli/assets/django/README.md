# HackZero: Django and Python

A standalone Django 5.2 LTS starter with sign-in, member and operator dashboards and the optional features listed in `features.json`. It runs locally without provider credentials.

## Requirements

Python 3.12-3.14 and uv.

## Run locally

```sh
uv sync --locked
uv run --locked python manage.py migrate
uv run --locked python manage.py runserver
```

Open `http://127.0.0.1:8000` and use `/sign-in/` for an isolated member demo. Run `uv run --locked python manage.py createsuperuser` for a local operator account.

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

Serve `hackzero.wsgi:application` behind HTTPS with `DJANGO_SETTINGS_MODULE=hackzero.settings.production`. Set `DJANGO_SECRET_KEY` (at least 50 characters), `DJANGO_ALLOWED_HOSTS`, and the PostgreSQL settings `DJANGO_DB_HOST`, `DJANGO_DB_PORT`, `DJANGO_DB_NAME`, `DJANGO_DB_USER` and `DJANGO_DB_PASSWORD`. Run migrations before serving requests. Set `DJANGO_ALLOW_DEMO=1` only for public demo sessions. Optional feature settings are listed under `environmentNames` in `features.json`.

## Features

`features.json` lists the installed features, their routes, environment variable names and dependencies. Use the bundled Supertrack skill (`/supertrack` in Claude Code or `$supertrack` in Codex) to audit, remove or restore features.
