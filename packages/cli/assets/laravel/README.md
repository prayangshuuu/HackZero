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

## Blade design workflow

Use Manrope, Floral White surfaces, Jet text and Coral for primary actions. In dark mode, use Jet for the canvas, a lighter Jet surface for cards and Floral White for text. Use Jet text on Coral buttons in both modes. Use hairline borders and flat surfaces, with pill buttons, rounded fields and rounded cards.

Extend `layouts.app` for new pages. Use the shared page heading for workbench screens, `.panel` for related fields or records, and `.button` or `.button.outline` for links that act as buttons. The auth kit has a dedicated guest layout for account forms. Keep navigation entries and views inside their owning kit or document the shared integration in the manifest and its CLI removal recipe.

Use real links for navigation and native forms for mutations. Apply authorization and validation in the controller, include CSRF protection, and make success, errors and empty states readable without relying on color. Give buttons accessible names and preserve visible focus. Load page-specific CSS through the `styles` stack and keep JavaScript in local assets. Test the narrow viewport and both themes, then run the checks above.

### Optional authentication email

Password reset, address verification and email login codes use the standard Laravel SMTP mailer.
Set `MAIL_MAILER=smtp`, `MAIL_HOST`, `MAIL_PORT`, and `MAIL_FROM_ADDRESS` on the server. Set
`MAIL_SCHEME`, `MAIL_USERNAME`, and `MAIL_PASSWORD` as required by your SMTP provider. Set `APP_URL`
to the application's public origin for account links. Run `php artisan migrate` when updating an
existing installation. Members can verify their address under **Security settings** before using login codes.
Passwords and sample accounts work without SMTP.

### Platform foundation kits

Install the capabilities your app uses. Laravel provides `user-management`,
`system-settings`, `maintenance-mode`, `branding`, `api-keys`, `email-sign-in`, `passkeys`,
`referrals`, `help-portal`, and `support-tickets`. The account and staff
dashboards are included by `auth`. Create a real staff account with
`php artisan hackzero:operator` before managing platform records.

On Laravel, run `composer install` and `php artisan migrate` after changing
the installed kits. Passkeys require HTTPS in production and an `APP_URL`
that matches the browser origin. For local testing, use `http://localhost`
with the application's port.
