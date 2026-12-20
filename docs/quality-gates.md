# Quality gates

GitHub Actions runs the jobs below on pushes and pull requests. Shared changes trigger every check. Run the same gates locally before committing and verify the checks for the pushed commit.

## TypeScript

Run in `stacks/typescript` with Node.js 24 or 26 and npm 11.

```sh
npm ci
npm run lint
npm run format:check
npm run typecheck
npm run build
npm test
npm audit
```

From the repository root, run `node tests/verify-typescript-isolation.mjs` after staging intended TypeScript files. The check builds and tests a tracked stack export with chat removed, then restores chat from the same source. Both passes use a Vercel-style session and temporary database configuration.

## Django

Run in `stacks/django` with uv and Python 3.12–3.14.

```sh
uv sync --locked
uv run --locked ruff check .
uv run --locked ruff format --check .
uv run --locked python manage.py check
DJANGO_ALLOWED_HOSTS=localhost DJANGO_HSTS_INCLUDE_SUBDOMAINS=1 DJANGO_HSTS_PRELOAD=1 \
  DJANGO_SECRET_KEY="$(uv run --locked python -c 'from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())')" \
  uv run --locked python manage.py check --deploy --settings=hackzero.settings.production --fail-level WARNING
uv run --locked python manage.py makemigrations --check --dry-run
uv run --locked python manage.py test
uv run --locked python manage.py collectstatic --noinput
uv run --locked pip-audit
```

From the repository root, run `uv sync --locked --project tests` followed by `uv run --locked --project tests python tests/verify_django_isolation.py`. This check uses a temporary Git index export, verifies migrations and the standalone stack with chat removed, then restores chat and checks that a previously saved support ticket still exists.

## Laravel

Run in `stacks/laravel` with PHP 8.3–8.5 and Composer 2.11.4.

```sh
composer validate
composer install --no-interaction --prefer-dist
composer lint
composer test
(
  export APP_KEY="$(php artisan key:generate --show)"
  php artisan route:list
  php artisan config:cache
  php artisan config:clear
)
composer audit --locked
```

The routing and configuration check uses a temporary application key for encrypted sessions. Composer validation reports an advisory about the pending license decision.

From the repository root, run `uv sync --locked --project tests` followed by `uv run --locked --project tests python tests/verify_laravel_isolation.py` after staging intended Laravel files. The check exports the staged stack to a temporary directory. It removes chat files, the route, navigation, configuration keys, environment declarations and the registry entry, and fails on any remaining reference. It then installs from the lockfile, runs lint, tests and a chat absence test, migrates a file database, and checks routes, cached configuration and the dependency audit. Finally, it restores chat from the same source, repeats the checks, and confirms that a saved support ticket survived.

## CLI

Run in `packages/cli` with Node.js 24 or 26 and npm 11.

```sh
npm ci
npm run lint
npm run format:check
npm run typecheck
npm run build
npm test
npm audit
npm pack --dry-run
```

Tests bundle templates from the Git index, so stage intended stack, skill, schema and CLI asset changes first. `npm pack --dry-run` runs the bundle and build and lists the package contents without publishing. The package is private and must not be published without owner authorization.

## End-to-end CLI

From the repository root, with Node.js, uv and the runtime of each tested stack, run `uv sync --locked --project tests` followed by `uv run --locked --project tests python tests/verify_cli_e2e.py [typescript|django|laravel ...]` after staging intended changes. CI runs one job per stack.

For each stack, the gate installs, bundles and builds the CLI and generates a full project. It checks the Supertrack contract: identical skill copies, the bundled schema, the `AGENTS.md` pointer and the manifest validated against the schema and project files. It runs the stack's gates, including deployment checks: Vercel-mode tests for TypeScript, `check --deploy` for Django, and a production migration, routes and cached configuration for Laravel. It then stores fictional records for Django and Laravel and removes every optional feature with the CLI. It proves the result matches a fresh minimal generation with only migration history kept, and runs the gates again. Finally, it restores every feature and proves the source matches a fresh full generation. TypeScript `package.json` and the lockfile are exempt from that comparison, because npm resolves the template's ranges. It runs the gates again and confirms the records survived both changes.

## Registry and security

From the repository root, install the isolated maintainer tools and run the shared tests. After explicitly staging the intended public files, run these checks with Gitleaks 8.30.1.

```sh
uv sync --locked --project tests
uv run --locked --project tests python -m unittest discover -s tests -v
test -z "$(git ls-files -ci --exclude-standard)"
git diff --cached --check
git diff --cached
gitleaks git --staged --redact=100 .
```

Review changed source, workflow permissions, config defaults, and the staged file list. CI scans the complete checked-out source tree. Treat dependency audit findings or suspected real credentials as blockers to delivery until investigated. Rotate any exposed credential before attempting cleanup.
