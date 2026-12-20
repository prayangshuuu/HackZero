# create-hackzero

The HackZero CLI generates one standalone starter. It runs from this repository and is not published to npm. The intended public command is `npx create-hackzero@latest my-app --stack typescript`, which will only work after an authorized release.

## Use from a checkout

```sh
cd packages/cli
npm ci
npm run bundle
npm run build
node dist/cli.js my-app --stack typescript
```

Stacks are `typescript` (aliases `ts`, `next`, `nextjs`), `django` (`python`, `py`) and `laravel` (`php`). Run `node dist/cli.js --list-stacks` or `--help` for details. In an interactive terminal, the CLI prompts for a missing directory or stack. Elsewhere, both are required, and missing or unknown values exit with status 2.

## What is generated

The target receives only the selected stack's tracked files, with its lockfile and installed `features.json`. It also receives the Supertrack skill and its `.agents` and `.claude` discovery mirrors, `schemas/feature.schema.json`, a standalone `README.md`, `AGENTS.md`, `CLAUDE.md` and a stack `.gitignore`. Generated projects run without this repository or the CLI.

## Change an existing project

Run these inside a generated project, or pass `--dir <project>`:

```sh
node dist/cli.js list
node dist/cli.js remove ai-chat --dry-run
node dist/cli.js remove ai-chat
node dist/cli.js add ai-chat
```

- `list` shows installed features, what each requires and what depends on it, and the features this CLI's template can add.
- `remove` uses the same recipes as generation, so unrelated local edits are kept. It refuses core features, features that a kept feature still requires, and removals that would leave the feature's routes or settings referenced anywhere in the project source. Migration files are kept, because they may already be applied; existing tables and data are untouched. TypeScript packages are removed offline with npm.
- `add` restores features, and their requirements, from this CLI version's bundled template. It works out how each integration file looks with and without the feature. It refuses a file that has local changes or a different existing file, and it changes nothing until every file can be updated. TypeScript packages are reinstalled with the template's version ranges, which needs registry access. Run new migrations afterwards for Django and Laravel.
- Both commands support `--dry-run` and apply all changes as one transaction, rolled back on failure. They never read `.env` files, local databases, logs, dependency directories, build output or Laravel runtime storage, and refuse to write through symbolic links.

## Safety

- `npm run bundle` reads files from the Git index, so stage your changes first. It rejects symbolic links and unmerged entries. It writes versioned, checksummed archives to the ignored `templates/` directory.
- Before writing anything, the generator checks the archive format, every checksum and every path. It rejects absolute paths, traversal, case-insensitive duplicates, file and directory clashes, and paths for dependencies, version control, environment files other than `*.example`, keys, databases and logs.
- The target must be new or an empty directory. Existing files, file targets and symbolic-link targets are refused, and nothing is overwritten. Files are written to a temporary sibling directory and renamed into place only when complete. A failure or `Ctrl-C` removes the temporary directory.

## Features

Each template's `features.json` is the catalog for that stack. Core features are always generated. Optional features can be chosen:

```sh
node dist/cli.js --list-features --stack django
node dist/cli.js my-app --stack typescript --features workspace,tasks
node dist/cli.js my-app --stack laravel --without ai-chat
node dist/cli.js my-app --stack django --features none
```

`--features` keeps only the named optional features and adds what they require, reporting each addition. `--without` leaves features out and refuses when a kept feature still requires one of them. The two cannot be combined. In an interactive terminal, a prompted stack is followed by a feature prompt.

Left-out features are removed completely before anything is written: owned files and tests, routes, navigation links, configuration, environment declarations and manifest entries. For TypeScript, npm removes exclusive packages with `npm uninstall --package-lock-only --offline`, so `package.json` and the lockfile stay consistent without network access. Each removal uses a recipe in `src/recipes.ts`. Every edit must match exactly once, and generation fails if a removed route or environment name is still referenced. The generated `features.json` is the installed manifest and lists only what was generated.
