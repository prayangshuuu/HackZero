# HackZero

Three standalone hackathon starters with a landing page and a JSON health endpoint at `/health`. Each starter runs locally without provider credentials.

| Edition | Runtime | Lockfile |
| --- | --- | --- |
| Next.js 16 with TypeScript and Tailwind CSS | Node.js 24 or 26 with npm 11 | `stacks/typescript/package-lock.json` |
| Django 5.2 LTS | Python 3.12–3.14 with uv | `stacks/django/uv.lock` |
| Laravel 13 with Blade | PHP 8.3–8.5 with Composer 2.11.4 | `stacks/laravel/composer.lock` |

## Run locally

### Next.js

```sh
cd stacks/typescript
npm ci
npm run dev
```

Open `http://localhost:3000`. Use `npm run build` followed by `npm start` for a local production server. With a production build in place, `npm test` starts a separate server on a local port for smoke tests. For Vercel, select `stacks/typescript` as the project root and the Next.js preset. The included `vercel.json` runs `npm ci` and `npm run build`, and the stack supports Node.js 24 and 26.

Open `/sign-in` for an isolated member demo. The optional operator dashboard needs two independently generated high-entropy values: a stable `HACKZERO_SESSION_KEY` and `HACKZERO_OPERATOR_TOKEN`. Keep the operator token unset on public demo instances. Without a session key, a single local server generates an ephemeral signing key. Vercel sign-in needs a generated, shared `HACKZERO_SESSION_KEY` of at least 32 bytes. Set `HACKZERO_ORIGIN` to the exact HTTPS origin for a fixed domain. Leave it empty to use the request host for preview URLs. Sessions expire after 30 minutes. Signing out clears the browser cookie. Rotate the session key to invalidate existing sessions.

From the dashboard, open **Workspace** to edit a profile, manage projects, or load fictional samples. In a local checkout the database defaults to the ignored `.hackzero.db` file. Configure `HACKZERO_DATABASE_FILE` for a persistent volume or use `HACKZERO_DATABASE_URL` and `HACKZERO_DATABASE_TOKEN` for a shared libSQL database. The no-credentials Vercel demo uses instance-local scratch storage. Scratch storage belongs to one function instance and may disappear or be unavailable to another route. Configure remote libSQL for a full hosted demo that preserves edits across requests and functions. Signing in to a new demo creates a new workspace identity.

**Files and notifications** stores up to 10 private files of 256 KiB each, displays recent activity, and supports a local email preview. To allow an operator to send a test message, configure the TLS SMTP host, login, sender, and fixed recipient listed in `stacks/typescript/.env.example`. The local preview never contacts an email provider.

**Workspace chat** uses built-in local guidance by default. For optional OpenAI requests, set `OPENAI_API_KEY` and `HACKZERO_OPENAI_MODEL` on the server. Only the operator can select the provider mode, which sends recent messages to OpenAI and limits provider calls to 25 per UTC day per database. Local mode makes no provider calls.

The dashboard also includes **Analytics** for private workspace counts, **Maps** for an on-demand OpenStreetMap coordinate view, **Tasks** for a private checklist, and **File tools** for inspecting local UTF-8 files and formatting JSON in the browser. Map viewing sends the coordinates to OpenStreetMap. The other tools work without an external provider.

### Django

```sh
cd stacks/django
uv sync --locked
uv run --locked python manage.py migrate
uv run --locked python manage.py runserver
```

Open `http://127.0.0.1:8000`. Run `uv run --locked python manage.py test` for tests. For production, use `hackzero.wsgi:application` behind HTTPS with `DJANGO_SETTINGS_MODULE=hackzero.settings.production`. Supply a secret of at least 50 characters via `DJANGO_SECRET_KEY` and comma-separated hosts via `DJANGO_ALLOWED_HOSTS`. SQLite is configured for local development. Visit `/sign-in/` to start an isolated member demo, or use the `/api/v1` REST endpoints (`GET /api/v1/health`, `POST /api/v1/auth/token`, `DELETE /api/v1/auth/token`, `GET /api/v1/me`) defined in [the OpenAPI contract](contracts/openapi.json) with bearer tokens. Use `uv run --locked python manage.py createsuperuser` for a local operator account. In production, run Django migrations against PostgreSQL before serving requests. Set `DJANGO_DB_HOST`, `DJANGO_DB_PORT`, `DJANGO_DB_NAME`, `DJANGO_DB_USER`, and `DJANGO_DB_PASSWORD` for that database. The database connection uses `verify-full` SSL mode by default. Set `DJANGO_ALLOW_DEMO=1` to enable public demo sessions. Set `DJANGO_TRUST_PROXY_HTTPS=1` only behind a proxy that overwrites the incoming `X-Forwarded-Proto` header with the actual client scheme. Set `DJANGO_HSTS_INCLUDE_SUBDOMAINS=1` and, if the domain meets the preload requirements, `DJANGO_HSTS_PRELOAD=1` only after validating HTTPS coverage for the host namespace.

Open **Projects, files and notifications** from the Django dashboard. Projects and attachments are private to the signed-in account. Uploads are capped at 256 KiB per file. Email previews stay in the workspace. To enable staff delivery over TLS, configure `DJANGO_SMTP_HOST`, `DJANGO_SMTP_USER`, `DJANGO_SMTP_PASSWORD`, `DJANGO_SMTP_FROM`, and `DJANGO_SMTP_TO` for an SMTP server on port 465. Leave these unset to use previews only.

To run Django on its own, copy the tracked contents of `stacks/django` to an empty directory and run the setup commands above from that directory. The project contains its own templates, static assets, migrations, and uv lockfile.

Django **Workspace tools** shows private activity counts, a task list, and text and JSON inspection. Local chat gives built-in guidance. Staff can explicitly send a message to OpenAI when `OPENAI_API_KEY` and `DJANGO_OPENAI_MODEL` are configured. The app does not retain chat prompts.

### Laravel

```sh
cd stacks/laravel
composer install --no-interaction
cp -n .env.example .env
php artisan key:generate
test -f database/database.sqlite || touch database/database.sqlite
php artisan migrate
php artisan serve
```

Open `http://127.0.0.1:8000/sign-in` for the local demo, or use the `/api/v1` REST endpoints (`GET /api/v1/health`, `POST /api/v1/auth/token`, `DELETE /api/v1/auth/token`, `GET /api/v1/me`) defined in [the OpenAPI contract](contracts/openapi.json) with bearer tokens. Run `php artisan hackzero:operator operator@example.test` to create a staff account interactively. Laravel uses persistent database sessions and SQLite by default. Enable PHP PDO SQLite for local use. Run `composer test` to test against in-memory SQLite. The key is generated on your machine. For production, serve the `public/` directory with HTTPS, set `APP_ENV=production`, supply an application key using host-managed secrets, and configure `APP_URL` for the actual host. Apply migrations to the configured database. Existing local setups with `SESSION_DRIVER=array` use the database session driver outside tests. Production demo sessions are opt-in with `HACKZERO_DEMO=true`. Blade renders the landing page without frontend build tooling.

Open **Projects, files and notifications** from the Laravel dashboard. Attachments are private and limited to 256 KiB each. Email previews work without SMTP. Staff delivery uses the fixed sender and recipient and the optional TLS SMTP configuration in `stacks/laravel/.env.example`.

Laravel **Workspace tools** shows private activity counts, a task list, and text and JSON inspection. Local chat gives built-in guidance. Staff can explicitly send a message to OpenAI when `OPENAI_API_KEY` and `HACKZERO_OPENAI_MODEL` are configured on the server. Provider requests are bounded and paused for 15 seconds per account. The app does not retain chat prompts or submitted text.

The Laravel directory is a standalone Composer project. Copy `stacks/laravel` on its own and run the setup commands above; it does not read sibling stacks or the repository root. To remove optional chat, delete the `ai-chat` paths listed in `features.json`, its route and tools link, the `openai` block in `config/hackzero.php`, the two OpenAI lines in `.env.example`, and its manifest entry. Applied migrations and workspace data are unaffected. `tests/verify_laravel_isolation.py` repeats this removal and restoration.

## Flutter

Prerequisites: Flutter 3.x / Dart 3.6+. Run from `stacks/flutter`:

```sh
flutter pub get
flutter run --dart-define=API_BASE_URL=http://127.0.0.1:8000 --dart-define=BACKEND_STACK=django
```

`stacks/flutter` is a REST-API-backed Flutter client implementing the shared [OpenAPI contract](contracts/openapi.json) for whichever backend stack (`typescript`, `django`, or `laravel`) you target. Run `flutter analyze` and `flutter test` inside `stacks/flutter` to verify. Pair a Flutter app with a backend using `--flutter <dir>` during `hackzero new`, `install`, or `uninstall`, or run `hackzero sync-flutter <flutter-dir> -C <backend-dir>`.

## Maintainer tools

Supertrack is bundled at `skills/supertrack/SKILL.md`. Use `$supertrack` in Codex or `/supertrack` in Claude Code. The project discovery copies under `.agents/skills/` and `.claude/skills/` must match the canonical file byte-for-byte.

HackZero hands out blank apps and installable starter kits. The local CLI creates a blank app for one stack, then installs kits such as `auth` into it: `cd packages/cli && npm ci && npm run bundle && npm run build && node dist/cli.js new my-app --stack laravel`, then `node ../dist/cli.js install auth` inside `my-app`. The stacks in this repository are the full reference apps that every kit comes from. The CLI is not published to npm. See the [CLI guide](packages/cli/README.md). `tests/verify_cli_e2e.py` creates a blank app for each stack, installs, uninstalls and reinstalls every kit, and runs the stack's gates at each step.

See [architecture](docs/architecture.md), [quality gates](docs/quality-gates.md), [the OpenAPI contract](contracts/openapi.json), and [contributing](CONTRIBUTING.md). The license remains a release decision for the owner.
