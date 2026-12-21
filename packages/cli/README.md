# hackzero

The HackZero CLI creates a blank app for one stack and installs starter kits into it. It runs from this repository and is not published to npm. The intended public commands are `npx hackzero@latest new my-app --stack typescript` and `npx hackzero install auth`, which will only work after an authorized release.

## Use from a checkout

```sh
cd packages/cli
npm ci
npm run bundle
npm run build
node dist/cli.js new my-app --stack typescript
cd my-app
node ../dist/cli.js install auth
```

Stacks are `typescript` (aliases `ts`, `next`, `nextjs`), `django` (`python`, `py`), `laravel` (`php`) and `flutter` (`dart`, `mobile`). Run `node dist/cli.js stacks` or `--help` for details. In an interactive terminal, `hackzero` or `hackzero new` prompts for a missing directory and stack. Elsewhere, the directory and stack are required, and missing or unknown values exit with status 2.

## Commands and options

```sh
hackzero new <directory> --stack <stack> [--flutter <dir>]
hackzero list [-C <project>]
hackzero list --stack <stack>
hackzero install <kits...> [-C <project>] [--dry-run] [--flutter <dir>]
hackzero uninstall <kits...> [-C <project>] [--dry-run] [--flutter <dir>]
hackzero sync-flutter <dir> [-C <project>]
hackzero stacks
```

| Option                | Description                                                                                       |
| --------------------- | ------------------------------------------------------------------------------------------------- |
| `-s, --stack <stack>` | `typescript`, `django`, `laravel`, or `flutter` (with `new` or `list --stack`)                    |
| `--flutter <dir>`     | Sync kits with a companion Flutter app directory (`new`, `install`, `uninstall`)                  |
| `-C, --dir <project>` | Target project directory for `list`, `install`, `uninstall`, and `sync-flutter` (defaults to `.`) |
| `--dry-run`           | Preview changes for `install` or `uninstall` without modifying files                              |
| `-h, --help`          | Show CLI help                                                                                     |
| `-v, --version`       | Show CLI version                                                                                  |

## Blank apps

`new` creates a blank app: the stack's framework setup, styled layout, landing page and `/health` (plus `/api/v1/health` across TypeScript, Django and Laravel). It runs and passes its own checks with no kit installed. Run `hackzero install auth support-tickets` after creation. `--flutter <dir>` creates a blank companion Flutter app.

The target receives only the selected stack's files, with its lockfile and installed `features.json`. It also receives the Supertrack skill and its `.agents` and `.claude` discovery mirrors, `schemas/feature.schema.json`, a standalone `README.md`, `AGENTS.md`, `CLAUDE.md` and a stack `.gitignore`. Generated projects run without this repository or the CLI.

All editions use the same kit IDs and aliases. Flutter handles shared REST operations inside the app and opens the backend’s web workflow for actions such as passkey registration or account management.

## Starter kits

Run these inside a generated project, or pass `--dir <project>`:

```sh
node dist/cli.js list
node dist/cli.js install auth --dry-run
node dist/cli.js install ai --flutter ../my-flutter-app
node dist/cli.js uninstall ai
node dist/cli.js sync-flutter ../my-flutter-app -C ../my-backend
node dist/cli.js list --stack django   # kits of a stack, outside a project
```

| Kit                                                                                                                               | TypeScript | Django   | Laravel  | Flutter |
| --------------------------------------------------------------------------------------------------------------------------------- | ---------- | -------- | -------- | ------- |
| `auth` (sign-in, demo sessions, operator role, member/operator dashboards, `/api/v1/auth/token`, `/api/v1/me`; alias `dashboard`) | yes        | yes      | yes      | yes     |
| `database` (local SQLite & optional remote libSQL storage; alias `db`)                                                            | yes        | built in | built in | —       |
| `ai` (configurable AI provider & RAG workbench; aliases `rag`, `ai-rag`)                                                          | yes        | yes      | yes      | yes     |
| `system-settings` (platform-wide system settings CRUD; alias `settings`)                                                          | yes        | yes      | yes      | yes     |
| `audit-logs` (append-only platform audit logs; alias `audit`)                                                                     | yes        | yes      | yes      | yes     |
| `support-tickets` (support tickets & staff queue assignment; aliases `tickets`, `support`)                                        | yes        | yes      | yes      | yes     |
| `profile` (account & security settings; alias `account`)                                                                          | yes        | yes      | yes      | yes     |
| `user-management` (admin user management CRUD; alias `users`)                                                                     | yes        | yes      | yes      | yes     |
| `maintenance-mode` (platform maintenance mode toggle & bypass; alias `maintenance`)                                               | yes        | yes      | yes      | yes     |
| `help-portal` (help & FAQ portal CRUD; alias `faq`)                                                                               | yes        | yes      | yes      | yes     |
| `api-keys` (scoped account API key management; aliases `keys`, `tokens`)                                                          | yes        | yes      | yes      | yes     |
| `branding` (platform branding customization; alias `brand`)                                                                       | yes        | yes      | yes      | yes     |
| `registration` (self-service account registration)                                                                                | yes        | yes      | yes      | yes     |
| `referrals` (referral program & invite tracking; alias `referral`)                                                                | yes        | yes      | yes      | yes     |
| `passkeys` (passkey sign-in & device management; alias `webauthn`)                                                                | yes        | yes      | yes      | yes     |
| `email-sign-in` (one-time email-code sign-in; aliases `email-code`, `magic-code`)                                                 | yes        | yes      | yes      | yes     |

`list` shows the base app, each kit as installed or available, what it requires and what needs it.

- `install` adds kits, and the kits they require, from this CLI version's bundled templates. It works out how each integration file looks with and without the kit. It refuses a file that has local changes or a different existing file, and it changes nothing until every file can be updated. TypeScript packages are installed with the template's version ranges, which needs registry access. Run new migrations afterwards for Django and Laravel. Pass `--flutter <dir>` to sync a companion Flutter app's kits at the same time.
- `uninstall` removes kits with the same recipes, so unrelated local edits are kept. It refuses the base app, kits that an installed kit still requires, and removals that would leave the kit's routes or settings referenced anywhere in the project source. Migration files are kept, because they may already be applied; existing tables and data are untouched. TypeScript packages and Laravel kit Composer packages are removed offline in their manifests and lockfiles. Pass `--flutter <dir>` to sync a companion Flutter app's kits at the same time.
- `sync-flutter <dir>` aligns an existing Flutter app's installed kits with the backend project's installed compatible kits.
- Both support `--dry-run` and apply all changes as one transaction, rolled back on failure. They never read `.env` files, local databases, logs, dependency directories, build output or Laravel runtime storage, and refuse to write through symbolic links.
- Kits come from the CLI version that created the project. Use the same CLI version to install or uninstall them.

## How kits are built

The full apps in `stacks/` are the single source of every kit. Each stack's `features.json` is the catalog: entries with `removable: true` are kits, the rest are the base app. A blank app is the full app with every kit removed before anything is written: owned files and tests, routes, navigation links, configuration, environment declarations and manifest entries. Each kit has a recipe in `src/recipes.ts` for its shared integration points. Every edit must match exactly once, and generation fails if a removed route or environment name is still referenced. For TypeScript, npm removes a kit's packages with `npm uninstall --package-lock-only --offline`, so `package.json` and the lockfile stay consistent without network access.

## Safety

- `npm run bundle` reads files from the Git index, so stage your changes first. It rejects symbolic links and unmerged entries. It writes versioned, checksummed archives to the ignored `templates/` directory.
- Before writing anything, the generator checks the archive format, every checksum and every path. It rejects absolute paths, traversal, case-insensitive duplicates, file and directory clashes, and paths for dependencies, version control, environment files other than `*.example`, keys, databases and logs.
- The target must be new or an empty directory. Existing files, file targets and symbolic-link targets are refused, and nothing is overwritten. Files are written to a temporary sibling directory and renamed into place only when complete. A failure or `Ctrl-C` removes the temporary directory.
