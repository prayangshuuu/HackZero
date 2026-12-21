# Architecture

HackZero keeps Next.js, Django, Laravel, and Flutter in separate directories under `stacks/`. Each directory owns its framework entry points, runtime dependencies, lockfile, routes and smoke tests. The apps run independently and use framework-native tooling. Next.js is Vercel-first. Django requires a Python WSGI host and Laravel a PHP host serving its public directory. Hosting and provider limits depend on the selected plan.

Blank backends expose the landing page and `/health`. Blank Flutter apps expose a backend health check. Install `auth` to add sign-in and the guarded member and admin dashboards. The starter health payload contains only `{"status":"ok"}`. Django uses native account and session middleware, private member demo identities, local SQLite in development, and PostgreSQL in production. Laravel uses its native session guard, a database-backed session store, and server-side application keys. Next.js uses server-side session configuration and requires no external provider credentials.

TypeScript, Django, and Laravel all implement the shared REST contract in [the OpenAPI specification](../contracts/openapi.json) under `/api/v1`: the base app serves `GET /api/v1/health`, `auth` adds `POST /api/v1/auth/token`, `DELETE /api/v1/auth/token`, and `GET /api/v1/me`, and every optional kit (`system-settings`, `audit-logs`, `support-tickets`, `ai`, etc.) registers its own `/api/v1/*` endpoints when installed. Django implements this with Django REST Framework and hashed, revocable `tokens_apitoken` records, Laravel implements it with `routes/api.php` and `api_tokens`, and TypeScript implements it with Next.js App Router route handlers and signed JWT bearer tokens. `stacks/flutter` consumes the same `/api/v1` contract and can be kept synchronized with a backend project via `hackzero --flutter` or `hackzero sync-flutter`.

TypeScript account profiles and other private records are scoped to the server-verified session owner. Local SQLite and optional remote libSQL share parameterized queries. Configure shared storage for persistent multi-instance deployments.

The workspace, toolkit, role dashboards, billing and maps kits have been retired. Their original [Django migrations](migrations/django/) and [Laravel migrations](migrations/laravel/) are archived outside the active migration paths. Existing database records are preserved.

Laravel's optional AI adapter uses the framework HTTP client with a fixed endpoint, timeouts, no redirects and a bounded response body.

The Laravel UI uses Blade and the self-hosted Manrope, Coral, Floral White and Jet design system. The base app ships the public layout and saved light/dark theme. The auth kit owns sign-in and responsive member/operator navigation. Installed kits add their links to that navigation. The [Laravel starter guide](../packages/cli/assets/laravel/README.md#blade-design-workflow) documents the frontend workflow.

The Laravel profile kit includes account information and photo management, recent sign-ins and session controls, owner-scoped API tokens, and account webhooks. Web-issued tokens support explicit read and write permissions. Webhook subscriptions record the latest selected account event locally. Explicit remote delivery requires an exact HTTPS receiver and its public IPv4 address in server configuration. The transport pins the approved address and disables redirects. [OWASP SSRF prevention](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html), [cURL address resolution](https://curl.se/libcurl/c/CURLOPT_RESOLVE.html).

Laravel's platform foundation uses independently installable kits for user management, API keys, passkeys, maintenance, branding, referrals, and the public help portal. Maintenance kits apply the system-settings flag across the web backends and keep staff recovery and health checks available. TypeScript pauses member dashboards and protected API requests. Passkey ceremonies use Laravel Passkeys, with its locked Composer packages removed from generated apps that omit the kit. Django also ships independently installable user management, account profile, API keys, help, and branding kits.

## Feature manifests

Each stack has a `features.json` manifest describing installed core, landing and health behavior. The centrally versioned contract is `schemas/feature.schema.json`. Runtime and build commands do not read the manifest or depend on the maintainer validator. A standalone generation tool can copy the applicable schema for local agent operations.

An upstream catalog belongs outside the installed manifests. Its `catalog` kind supports `planned` entries. A future contract version must define compatible available templates before the CLI can install them. IDs and aliases are unique. Dependencies must resolve within the manifest and be acyclic. Installed features cannot conflict. Owned paths are stack-relative and are checked on disk, including symlink resolution. Explicit ownership is required before removing code. Shared hooks identify integration points that agents must inspect and edit narrowly. Verification values are identifiers and cannot be executed as commands.

The separately distributed CLI will generate only the selected stack and its compatible features. Its runtime is required only for generation, and the app uses its own native runtime afterwards. The proposed interface is documented in [the CLI contract](../packages/cli/README.md).

## Supertrack and Git

The canonical Supertrack skill and both discovery copies are public. Operate on the selected stack, verify metadata against actual files, retain shared integrations, and run applicable quality gates after adding, replacing or removing code. Treat registry errors as a reason to inspect or repair ownership before changing code.

Keep private planning records, reports, secrets, local data and caches outside the public diff. Runtime configuration belongs in host-managed environment variables or ignored local files. Track sanitized examples and dependency locks.

## CLI

`packages/cli` is an independent TypeScript package with no runtime dependencies. A bundle step reads each stack's staged files from the Git index, adds the Supertrack skill and its mirrors, the feature schema and stack-specific README, agent and ignore files, and writes one checksummed JSON archive per stack. Archives avoid npm's handling of dotfiles such as `.gitignore`. The generator verifies the whole archive before writing, stages the project in a temporary sibling directory, and renames it into a new or empty target, so a failed run leaves no partial project.

Generated apps start blank: the base app (framework core, layout, landing page and health route) with every starter kit removed. Kits are the manifest's removable features, including `auth`, which carries sign-in and the dashboards, and other capabilities in the shared catalog. The full stacks are the single source of kit code. All editions publish the same kit IDs and aliases. The CLI adds kits after creation through `install`. The template's installed manifest doubles as the stack catalog. Selection resolves IDs and aliases, adds requirements to include lists, rejects exclusions that a kept feature needs, and removes features with dependents first. Removal recipes in the CLI hold only shared-hook edits written against each stack's files. Owned paths, packages and environment names come from the manifest. Tests apply every valid exclusion set for each stack.

The `list`, `install` and `uninstall` commands of the `hackzero` CLI operate on a generated project. Removal applies the recipes to project files in memory and keeps migration history. Restoration computes each integration file's expected content with and without the feature from the bundled template, and refuses files that do not match the expected current content. Changes are applied as a transaction with in-memory backups.
