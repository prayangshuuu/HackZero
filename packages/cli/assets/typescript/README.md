# HackZero: Next.js and TypeScript

A standalone Next.js 16 starter that you extend with HackZero starter kits. It runs locally without provider credentials.

## Requirements

Node.js 24 or 26 with npm 11.

## Run locally

```sh
npm ci
npm run dev
```

Open `http://localhost:3000`. Copy `.env.example` to `.env.local` only to configure installed kits.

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
npm run lint
npm run format:check
npm run typecheck
npm run build
npm test
npm audit
```

`npm test` needs a production build. It starts a separate local server for smoke tests.

## Deploy

On Vercel, use the Next.js preset. `vercel.json` runs `npm ci` and `npm run build`. Set the settings of your installed kits from `.env.example` as Vercel environment variables, generating fresh values for keys and tokens. Provider free tiers and limits change, so check them before relying on one.
