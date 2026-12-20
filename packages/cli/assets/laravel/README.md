# HackZero: Laravel and PHP

A standalone Laravel 13 starter with Blade, sign-in, member and operator dashboards, private projects, files and notifications, workspace tools and optional AI chat. It needs no frontend build step and runs locally without provider credentials.

## Requirements

PHP 8.3-8.5 with the PDO SQLite extension, and Composer 2.

## Run locally

```sh
composer install --no-interaction
cp -n .env.example .env
php artisan key:generate
touch database/database.sqlite
php artisan migrate
php artisan serve
```

Open `http://127.0.0.1:8000/sign-in` for the local demo. Run `php artisan hackzero:operator operator@example.test` to create a staff account interactively.

## Checks

```sh
composer validate
composer lint
composer test
composer audit --locked
```

## Deploy

Serve the `public/` directory over HTTPS with `APP_ENV=production`, an application key from host-managed secrets, and `APP_URL` set to the real host. Apply migrations to the configured database. Production demo sessions are opt-in with `HACKZERO_DEMO=true`. SMTP (`HACKZERO_SMTP_*`) and OpenAI (`OPENAI_API_KEY`, `HACKZERO_OPENAI_MODEL`) are optional and staff-only.

## Features

`features.json` lists the installed features, their routes, environment variable names and dependencies. Use the bundled Supertrack skill (`/supertrack` in Claude Code or `$supertrack` in Codex) to audit, remove or restore features.
