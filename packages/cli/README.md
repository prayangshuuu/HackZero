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

## Safety

- `npm run bundle` reads files from the Git index, so stage your changes first. It rejects symbolic links and unmerged entries. It writes versioned, checksummed archives to the ignored `templates/` directory.
- Before writing anything, the generator checks the archive format, every checksum and every path. It rejects absolute paths, traversal, case-insensitive duplicates, file and directory clashes, and paths for dependencies, version control, environment files other than `*.example`, keys, databases and logs.
- The target must be new or an empty directory. Existing files, file targets and symbolic-link targets are refused, and nothing is overwritten. Files are written to a temporary sibling directory and renamed into place only when complete. A failure or `Ctrl-C` removes the temporary directory.

Feature selection (choosing a subset of features) is not implemented yet.
