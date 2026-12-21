# HackZero

Modular hackathon boilerplates and starter kits across **Next.js (TypeScript)**, **Django (Python)**, **Laravel (PHP)**, and **Flutter (Dart)**. Each backend stack runs standalone without paid provider credentials, exposes a landing page and `/health` check, shares a unified **Manrope / Coral / Floral White / Jet** light & dark UI, and implements the shared `/api/v1` REST contract in [contracts/openapi.json](contracts/openapi.json).

| Edition | Runtime | Lockfile | Directory |
| --- | --- | --- | --- |
| Next.js 16 (TypeScript + Tailwind CSS) | Node.js 24 or 26 with npm 11 | `stacks/typescript/package-lock.json` | `stacks/typescript` |
| Django 5.2 LTS (Python + DRF) | Python 3.12–3.14 with uv | `stacks/django/uv.lock` | `stacks/django` |
| Laravel 13 (PHP + Blade) | PHP 8.3–8.5 with Composer 2.11.4 | `stacks/laravel/composer.lock` | `stacks/laravel` |
| Flutter (Dart REST client) | Flutter 3.x / Dart 3.6+ | `stacks/flutter/pubspec.lock` | `stacks/flutter` |

## Shared architecture & kits

- **Free-tier-first & credential-free demo**: Every backend starts with SQLite locally, server-verified sessions, and demo member sign-in without external API keys. TypeScript admin sign-in uses a configured operator token.
- **Unified UI**: All three web stacks use the self-hosted Manrope font, Coral (`#FF7F50`), Floral White (`#FFF8F3`), and Jet (`#343434`) palette with persisted light/dark mode toggles and split-screen sign-in layouts. All three web editions offer installable registration, email-code sign-in, and passkeys.
- **Shared REST API (`/api/v1`)**: `GET /api/v1/health`, `POST /api/v1/auth/token`, `DELETE /api/v1/auth/token`, `GET /api/v1/me`, and endpoints for installed kits (`system-settings`, `audit-logs`, `support-tickets`, `ai`, etc.) defined in [contracts/openapi.json](contracts/openapi.json).
- **Base app modules** (`removable: false`, included in every blank `hackzero new` app): `core`, `landing`, `health`, `ui`.
- **Installable starter kits** (`removable: true`, managed via `hackzero install` / `uninstall`):

| Kit ID | Aliases | Description | Requires | TypeScript | Django | Laravel | Flutter |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `auth` | `dashboard` | Authentication, demo sessions, member & operator dashboards, `/api/v1/auth/token`, `/api/v1/me` | `ui` (`core`, `ui` on TS) | yes | yes | yes | yes |
| Database infrastructure | — | Local SQLite with optional remote storage | — | built in | built in | built in | — |
| `ai` | `rag`, `ai-rag` | Configurable AI provider & RAG workbench | `auth` (`database`, `auth` on TS) | yes | yes | yes | yes |
| `system-settings` | `settings` | Platform-wide system settings CRUD | `auth` (`database`, `auth` on TS) | yes | yes | yes | yes |
| `audit-logs` | `audit` | Append-only platform audit logs | `auth` (`database`, `auth` on TS) | yes | yes | yes | yes |
| `support-tickets` | `tickets`, `support` | Support tickets & staff queue assignment | `auth` (`database`, `auth` on TS) | yes | yes | yes | yes |
| `profile` | `account` | Account and security settings | `auth` (`database`, `auth` on TS) | yes | yes | yes | yes |
| `user-management` | `users` | Admin user management CRUD | `auth` (`database`, `auth` on TS) | yes | yes | yes | yes |
| `maintenance-mode` | `maintenance` | Platform maintenance mode toggle & bypass | `system-settings` | yes | yes | yes | yes |
| `help-portal` | `faq` | Help & FAQ portal CRUD | `auth` (`database`, `auth` on TS) | yes | yes | yes | yes |
| `api-keys` | `keys`, `tokens` | Scoped account API key management | `auth` (`database`, `auth` on TS) | yes | yes | yes | yes |
| `branding` | `brand` | Platform branding customization | `auth` (`database`, `auth` on TS; `system-settings` on Django) | yes | yes | yes | yes |
| `registration` | — | Self-service account registration | `auth` (`database`, `auth` on TS) | yes | yes | yes | yes |
| `referrals` | `referral` | Referral program & invite tracking | `registration` (TS, Django) / `auth` (Laravel, Flutter) | yes | yes | yes | yes |
| `passkeys` | `webauthn` | Passkey sign-in & device management | `auth` (`database`, `auth` on TS) | yes | yes | yes | yes |
| `email-sign-in` | `email-code`, `magic-code` | One-time email-code sign-in | `auth` (`database`, `auth` on TS) | yes | yes | yes | yes |

Email-code sign-in requires a configured mail transport. Set the `HACKZERO_SMTP_*` variables for TypeScript, `DJANGO_SMTP_*` for Django, or Laravel’s `MAIL_*` settings.

## Run locally

### Next.js (`stacks/typescript`)

```sh
cd stacks/typescript
npm ci
npm run dev
```

Open `http://localhost:3000` (and `/sign-in` for the demo session). Run `npm run build && npm test` to verify the production build and smoke/API tests.

- **Vercel**: Select `stacks/typescript` as the project root with the Next.js preset (`vercel.json` runs `npm ci` and `npm run build`).
- **Sessions & Operator access**: Set a 32+ byte `HACKZERO_SESSION_KEY` for persistent/Vercel deployments, and optionally `HACKZERO_OPERATOR_TOKEN` for operator sign-in (leave unset on public demos). Set `HACKZERO_ORIGIN` to the exact HTTPS origin on fixed domains.
- **Database**: Defaults to the ignored `.hackzero.db` SQLite file; configure `HACKZERO_DATABASE_FILE` for a persistent volume or `HACKZERO_DATABASE_URL` + `HACKZERO_DATABASE_TOKEN` for libSQL.
- **AI RAG & provider**: Uses local guidance by default. Optionally set `OPENAI_API_KEY` and `HACKZERO_OPENAI_MODEL` on the server (operator-selectable, capped at 25 provider calls per UTC day per database).

### Django (`stacks/django`)

```sh
cd stacks/django
uv sync --locked
uv run --locked python manage.py migrate
uv run --locked python manage.py runserver
```

Open `http://127.0.0.1:8000` (and `/sign-in/` for the demo session). Run `uv run --locked python manage.py test` for tests.

- **Staff accounts**: Create a local operator with `uv run --locked python manage.py createsuperuser`.
- **Production**: Run `hackzero.wsgi:application` behind HTTPS with `DJANGO_SETTINGS_MODULE=hackzero.settings.production`, `DJANGO_SECRET_KEY` (50+ chars), `DJANGO_ALLOWED_HOSTS`, and PostgreSQL (`DJANGO_DB_HOST`, `DJANGO_DB_PORT`, `DJANGO_DB_NAME`, `DJANGO_DB_USER`, `DJANGO_DB_PASSWORD`, `verify-full` SSL by default). Set `DJANGO_ALLOW_DEMO=1` only if public demo sign-in is desired, `DJANGO_TRUST_PROXY_HTTPS=1` behind a trusted TLS proxy, and `DJANGO_HSTS_INCLUDE_SUBDOMAINS=1` / `DJANGO_HSTS_PRELOAD=1` only after validating HTTPS coverage.
- **Standalone use**: Copy the tracked contents of `stacks/django` to an empty directory and run the setup commands above.

### Laravel (`stacks/laravel`)

```sh
cd stacks/laravel
composer install --no-interaction
cp -n .env.example .env
php artisan key:generate
test -f database/database.sqlite || touch database/database.sqlite
php artisan migrate
php artisan serve
```

Open `http://127.0.0.1:8000/sign-in` (or another port with `--port=8002`). Run `composer test` to test against in-memory SQLite.

- **Staff accounts**: Create a staff account interactively with `php artisan hackzero:operator operator@example.test`.
- **Production**: Serve `public/` over HTTPS with `APP_ENV=production`, a host-managed `APP_KEY`, and `APP_URL`. Demo sign-in is opt-in in production via `HACKZERO_DEMO=true`.
- **AI RAG & provider**: Supports local mode without provider credentials; staff can configure an optional server-side provider.
- **Standalone use**: Copy `stacks/laravel` on its own and run the setup commands above.

### Flutter (`stacks/flutter`)

```sh
cd stacks/flutter
flutter pub get
flutter run --dart-define=API_BASE_URL=http://127.0.0.1:8000 --dart-define=BACKEND_STACK=django
```

`stacks/flutter` is a REST client implementing [contracts/openapi.json](contracts/openapi.json) for whichever backend stack (`typescript`, `django`, or `laravel`) you target. Run `flutter analyze` and `flutter test` inside `stacks/flutter` to verify. Flutter opens the selected backend’s web flows for account management, registration, email codes, and passkeys. Those flows use the browser’s session. Pair or sync a Flutter app with a backend using `hackzero new ... --flutter <dir>` or `hackzero sync-flutter <flutter-dir> -C <backend-dir>`.

## CLI & maintainer tools

### CLI (`packages/cli`)

Build and run the CLI from a repository checkout:

```sh
cd packages/cli
npm ci && npm run bundle && npm run build
node dist/cli.js new my-app --stack laravel
cd my-app && node ../dist/cli.js install auth
```

**Commands:**

```sh
hackzero new <directory> --stack <stack> [--flutter <dir>]
hackzero list [-C <project>]
hackzero list --stack <stack>
hackzero install <kits...> [-C <project>] [--dry-run] [--flutter <dir>]
hackzero uninstall <kits...> [-C <project>] [--dry-run] [--flutter <dir>]
hackzero sync-flutter <dir> [-C <project>]
hackzero stacks
```

| Option | Description |
| --- | --- |
| `-s, --stack <stack>` | Stack (`typescript`, `django`, `laravel`, `flutter`) |
| `--flutter <dir>` | Sync kits with a companion Flutter app directory (`new`, `install`, `uninstall`) |
| `-C, --dir <project>` | Target project directory for `list`, `install`, `uninstall`, `sync-flutter` (defaults to `.`) |
| `--dry-run` | Preview changes for `install` or `uninstall` without modifying files |
| `-h, --help` | Show CLI help |
| `-v, --version` | Show CLI version |

See [packages/cli/README.md](packages/cli/README.md) for full details.

- **Supertrack skill**: Canonical instructions live at [skills/supertrack/SKILL.md](skills/supertrack/SKILL.md) (mirrored under `.agents/skills/` and `.claude/skills/`). Use `$supertrack` in Codex or `/supertrack` in Claude Code.
- **Verification & quality gates**: Run `tests/verify_cli_e2e.py`, `tests/verify-typescript-isolation.mjs`, `tests/verify_django_isolation.py`, and `tests/verify_laravel_isolation.py` as documented in [docs/quality-gates.md](docs/quality-gates.md).

## Documentation

- [Architecture](docs/architecture.md)
- [Quality gates](docs/quality-gates.md)
- [OpenAPI contract](contracts/openapi.json)
- [CLI guide](packages/cli/README.md)
- [Contributing](CONTRIBUTING.md)

The license remains a release decision for the owner.
