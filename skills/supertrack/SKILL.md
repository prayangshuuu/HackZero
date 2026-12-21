---
name: supertrack
description: Manage HackZero hackathon boilerplates and generated applications in TypeScript/Next.js, Python/Django, PHP/Laravel, and Flutter. Use when asked to list, add, restore, replace, audit or completely remove features, adjust a CLI-generated project, validate deployment readiness, or execute a numbered HackZero coding prompt with strict scope, security, testing, reporting and Git delivery rules.
---
# Supertrack — HackZero agent coding

## Operating contract

- Work on the requested stack only. Treat the three backend stacks as independent applications. Flutter is a separate client that synchronizes installed kits with its selected backend. Use native tooling and avoid additional runtime languages. Framework-required markup, CSS, SQL and build assets are permitted.
- Preserve free-tier-first, credential-free demo operation. Do not add payment, billing or subscription functionality. Never require a paid provider; treat external services and their limits as optional.
- Deliver working code, not disabled flags, cosmetic placeholders, or unsupported success claims. Preserve unrelated work and existing public APIs where feasible.
- Follow the repository's applicable instructions, public architecture and quality gates. For conflicts with a prompt, stop and ask before broadening scope, weakening security, or bypassing checks.

## Platform foundation

- Use the owner's Unreleased Audio source as the design/layout reference when adapting its UI or platform workflows, but never ship Unreleased Audio brand names, store logos, or external `unreleasedaudio.com` links in public HackZero templates. Carry over the authorized layout and interaction states with HackZero branding. Implement the smallest working native version of each kit. Review shared assets before including them in a public template.
- Keep the starter focused on authentication, member and admin dashboards, user management, account and security settings, system settings, maintenance, API keys, referrals, branding, help and FAQs, and support. Keep retired workspace, project, file, notification, toolkit, billing and maps features out of the catalog.

## Blank apps and kit parity

- Every new app contains only the selected framework, landing screen, base layout and health check. This applies to interactive creation and new Flutter companions. Creation has no kit prompt or install option. Users opt in with `hackzero install` after creation. Adding required kits during an explicit installation is allowed.
- Keep one public set of kit IDs across TypeScript, Django, Laravel and Flutter. Keep framework infrastructure out of the selectable catalog. Register each independent feature behind its own kit and declare the required kits explicitly.
- Verify that each kit works after an independent install and that uninstall removes its routes and navigation while preserving applied migrations and stored data. Test client workflows against the real backend. Flutter may open an installed kit's web flow when the REST contract lacks that operation. Use the backend's actual URL and label the browser handoff.
- Keep full templates as maintainer sources. Check the generated blank app, a selected installation, and uninstall/reinstall for every stack. Establish functional parity with workflow tests in addition to comparing catalogs.
- Provide create, list/read, edit and delete or reset for resources managed by a kit when applicable. Treat logs as append-only, show credential values only at issuance, and authorize every operation at the server. Use provider-free demonstrations and never copy production data or credentials.

## Discover the target

1. Locate the repository or generated project root; inspect Git status, branch, safe remote identity (redact embedded credentials), tracked files, applicable AGENTS.md, architecture, package manifests, lockfiles, installed feature registry, feature catalog and CLI templates.
2. Resolve stack using the manifest and framework markers: Next.js config/package.json; manage.py and Django dependencies; artisan and composer.json; pubspec.yaml for Flutter. In a monorepo, resolve the named stack or ask which stack if ambiguous. Do not modify every stack unless explicitly requested. A generated standalone project must work without its parent monorepo.
3. Inspect actual implementation and tests. Treat registry metadata as an ownership hint, not proof. Distinguish installed code, partial implementation, available compatible templates, blocked features and planned-only features. Never advertise a planned feature as installable.
4. If executing a numbered prompt, read docs/promt/master_promt.MD, the explicitly requested docs/promt/promt_N.md, docs/promt_checklist.md and relevant previous reports when available. Do not invent missing reports or silently advance. Stop if prerequisite gates are incomplete.

## Registry and catalog

Use the repository's canonical schema; if none exists, propose a documented, versioned JSON schema rather than scattering metadata. Give each feature a stable kebab-case ID, name, stack, status, aliases, ownership paths, shared integration points, routes, environment variable names (never values), direct dependency names, required features, conflicts, data/migration implications and verification commands. Keep the installable catalog separate from installed manifest. Validate paths are relative and contained by the selected project; reject traversal, unsafe symlinks and untrusted shell commands. Core non-removable files must be explicit. Derive reverse dependencies rather than trusting stale lists.

## Read-only commands

For requests such as "list all features", "what can I remove?", or "audit unused features", reconcile the actual files, routes, imports, manifests and runtime configuration with the registry. Report table columns: feature, stack, status, requires, required by, removable, evidence or gap. Do not edit files, install dependencies, commit or push for read-only requests.

## Complete removal

1. Resolve the feature ID and aliases. Find owned code, routes, adapters, API handlers, middleware, UI navigation, assets, tests, migrations, fixtures, environment declarations, runtime and build configuration, docs and generated-project/template copies. Trace imports, dynamic loading and reverse dependencies. Scope repository-wide template edits only if the user requested to change the upstream boilerplate; a generated project's removal must not mutate upstream.
2. Identify dependent features and shared infrastructure. Ask before removing unrequested dependents, removing core modules, weakening authorization, or undertaking destructive external changes. If authentication removal would make private data public, keep access denied or remove the dependent private routes with approval. Never leave a protected endpoint publicly accessible.
3. Delete exclusively owned files; surgically edit shared integration points. Delete unused dependencies with the stack's package manager; regenerate its lockfile. Preserve shared dependencies. Remove feature-specific env declarations from examples, validation and deployment configuration. Do not print or reveal real env values. When cleanup is requested, local secret files may be edited narrowly without displaying values; never stage them.
4. Remove or update related navigation, tests, fixtures, deployment references and installed registry entries. Catalog references may remain in upstream metadata, but generated source must not ship removed implementation, unused SDKs, dead routes or dormant secrets. Do not delete migration history that may already be applied; propose a forward migration, obtain distinct approval for destructive data operations and verify backups. Never remove deployed cloud resources, live data or credentials without explicit separate approval.
5. Search the actual target tree for feature IDs, aliases, routes, symbols, SDKs and env names; inspect remaining references. Distinguish intentional catalog/history/negative-test references from residual runtime code. Test the removed route is absent or safely denied; test unaffected behavior. A feature flag alone is never complete removal.
6. Run verification and delivery. If any residual executable references or shared dependency conflicts remain, report them and do not call removal complete.

## Add, restore or replace

- Find compatible local templates and registry entries, or trusted versioned sources. Do not run unknown downloaded code. If no implementation exists, disclose that the feature is planned or newly implemented rather than restored.
- Resolve required features and conflicts; obtain approval if adding extra services or changing user-selected scope. Preserve local edits. Avoid duplicate dependencies and use the selected stack's native tools and lockfiles.
- Add routes, components, services, validation, error states, permissions, sanitized environment examples, tests, demo/mock behavior and docs. Separate secrets from clients and logs. Update installed metadata, and upstream catalog only if the upstream project is the requested target.
- When restoring, use a known version or source. Do not rely on old deleted directories remaining in generated projects.
- For a CLI change, test selection, unknown features, missing dependencies, conflicting selections, path safety, partial failures, no overwrite by default, isolated target directories, and generated app verification. Keep templates and released artifacts versioned; never silently publish a package, create external accounts, deploy or provision resources.

## Stack-specific cleanup and verification

- **TypeScript / Next.js:** inspect app routes, route handlers, server/client boundaries, components, hooks, libs, middleware/proxy, config, package.json and npm lock. Do not expose server secrets via NEXT_PUBLIC_ variables. Use the package manager declared by the project; run lint, formatting check, typecheck, tests and production build via real scripts.
- **Python / Django:** inspect installed apps, URLconf, settings, middleware, templates, static files, signals, models, admin, permissions, requirements/lock and migrations. Preserve CSRF, secure cookies and authorization. Use the declared Python dependency workflow; run lint/format, Django system checks, migration drift check, tests and configured type checks/build or collectstatic checks.
- **PHP / Laravel:** inspect service providers, routes, middleware, policies, controllers, Blade/views, configs, Composer/autoload, migrations and asset tooling. Maintain CSRF, mass-assignment protection and access checks. Use Composer and the declared frontend tool where necessary; run formatter/lint, configured static analysis, application tests, route/config checks and configured asset build.
- **Flutter:** run `flutter pub get`, `flutter analyze` and `flutter test`. Verify generated apps include screens for the selected backend's installed compatible kits and keep unsupported endpoints out of navigation.
- Use a clean, isolated test database when necessary; never run tests or migrations against a production database. Verify clean install using the lockfile and documented compatible runtime. Don't fabricate output, skip required tests, weaken scanners, or change gate configuration merely to make a failure disappear.

## Numbered prompt discipline

When the user requests Prompt N, work on Prompt N only. Do not create executable instructions for Prompt N+1 or implement future roadmap items. Fix failures caused by the current task within scope; report unrelated failures and request direction. Keep docs/promt/, docs/promt_report/ and docs/promt_checklist.md as local, ignored operational files. Public architecture, README, contribution guidelines, tests, registry/schema and the deliberately distributed Supertrack skill must remain versioned. Do not ignore the whole docs directory or deliberate skill integration.

Write a sanitized report to docs/promt_report/promt_N_report.md: objective, scope, implemented changes, files, dependency changes, tests/gate command and outcome, security review, blockers, commit hashes, push and remote CI state, what remains. No credentials, raw sensitive logs or private data. Update the checklist to '- [x] Prompt N _ done' only after all acceptance criteria, required checks, verified push and required CI pass; otherwise use '- [ ] Prompt N _ blocked/pending — reason'. Stop at the current prompt and request explicit authorization for the next one. Do not mark a future task complete.

## Security and Git delivery

- Before staging, check git status, ignored/tracked collisions and the exact diff. Explicitly stage only owned, intended public files. Never stage real .env files, private keys, tokens, API credentials, database dumps, local databases, logs with secrets, private prompt/report/checklist files, build caches or dependencies. Sanitized .env.example files with names and fictional placeholders may be tracked. Apply ignore rules recursively to stacks.
- Use secret scanning on staged changes and relevant tracked files; inspect dependency alerts/audits. If actual secret exposure is detected, stop before any push, do not echo the value, tell the user to revoke/rotate it and obtain approval for any history cleanup. .gitignore does not remove existing tracked secrets. Never force-push, overwrite unrelated work, bypass protected branches or disable hooks/tests.
- For each successful, coherent public-code task (including small fixes), run required checks, add tests for new behavior, commit only intended files using Conventional Commits (e.g. feat(cli): generate stack, fix(django): preserve auth guard, chore: harden gitignore), then push the current intended branch to its configured remote and verify the remote commit/CI when accessible. Do not invent a remote, credentials or branch; ask if ambiguous. If push is rejected or requires authentication, report the blocker without bypassing protections. Local-only logs or read-only/no-change actions do not justify empty commits.
- Follow HackZero's repository quality gates in docs/quality-gates.md. At minimum enforce stack-native lint/format, applicable type or static analysis, tests, build/framework checks, registry validation, secret scan and clean public diff. Do not certify the prompt complete while a required gate is unknown, unrun, failed or blocked.

## Final result

Report requested feature or prompt and selected stack, changes, added/removed packages and files, retained references with reasons, tests and gate results, commit/push/CI outcome, and any manual external cleanup. State whether completion is verified, partial or blocked. Never claim that a planned feature, remote data deletion, deployment, push or test succeeded without evidence.
