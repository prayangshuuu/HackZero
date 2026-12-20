# HackZero: Laravel and PHP

A standalone Laravel 13 starter with Blade that you extend with HackZero starter kits. It needs no frontend build step and runs locally without provider credentials.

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

Open `http://127.0.0.1:8000`. Run `php artisan migrate` again after installing a kit.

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
composer validate
composer lint
composer test
composer audit --locked
```

## Deploy

Serve the `public/` directory over HTTPS with `APP_ENV=production`, an application key from host-managed secrets, and `APP_URL` set to the real host. Apply migrations to the configured database. Installed kits list their settings in `.env.example` and under `environmentNames` in `features.json`.
