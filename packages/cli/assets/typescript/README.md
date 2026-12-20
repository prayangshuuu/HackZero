# HackZero: Next.js and TypeScript

A standalone Next.js 16 starter with sign-in, member and operator dashboards, a private workspace, files and notifications, optional AI chat, analytics, maps, tasks and file tools. It runs locally without provider credentials.

## Requirements

Node.js 24 or 26 with npm 11.

## Run locally

```sh
npm ci
npm run dev
```

Open `http://localhost:3000` and use `/sign-in` for an isolated member demo. Copy `.env.example` to `.env.local` only to configure optional settings. Without a session key, a single local server generates an ephemeral signing key. The workspace database defaults to the ignored `.hackzero.db` file.

## Checks

```sh
npm run lint
npm run format:check
npm run typecheck
npm run build
npm test
npm audit
```

`npm test` needs a production build. It starts a separate local server for smoke tests.

## Deploy

On Vercel, use the Next.js preset. `vercel.json` runs `npm ci` and `npm run build`. Set a generated `HACKZERO_SESSION_KEY` of at least 32 bytes. Configure `HACKZERO_DATABASE_URL` and `HACKZERO_DATABASE_TOKEN` for shared libSQL storage. Without them, hosted demos use instance-local scratch storage that may disappear. Keep `HACKZERO_OPERATOR_TOKEN` unset on public demos. SMTP and OpenAI settings in `.env.example` are optional and operator-only. Provider free tiers and limits change, so check them before relying on one.

## Features

`features.json` lists the installed features, their routes, environment variable names and dependencies. Use the bundled Supertrack skill (`/supertrack` in Claude Code or `$supertrack` in Codex) to audit, remove or restore features.
