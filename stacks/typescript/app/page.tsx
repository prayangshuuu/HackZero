import { ActionLink, Panel } from "../components/ui";

export default function Home() {
  return (
    <main id="main" className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
      <section
        aria-labelledby="hero-title"
        className="grid gap-8 py-12 sm:py-16 lg:grid-cols-2 lg:items-center"
      >
        <div className="space-y-5">
          <p className="text-xs font-bold uppercase tracking-widest text-[var(--ua-fg)]">
            TypeScript / Next.js edition
          </p>
          <h1
            id="hero-title"
            className="max-w-2xl text-4xl font-bold leading-[1.05] tracking-tight sm:text-6xl"
          >
            Build your next project with HackZero.
          </h1>
          <p className="max-w-lg text-lg leading-relaxed text-[var(--ua-muted)]">
            Start from a clean Next.js app and install the starter kits you
            need.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <ActionLink href="/sign-in">Sign in</ActionLink>
            <ActionLink href="/health" secondary>
              Check health
            </ActionLink>
          </div>
        </div>
        <Panel title="Run locally">
          <pre className="overflow-auto whitespace-pre-wrap rounded-2xl border border-[var(--ua-border)] bg-[var(--ua-surface)] p-4 font-mono text-sm leading-7">
            <code>{"npm ci\nnpm run dev"}</code>
          </pre>
          <p className="text-sm text-[var(--ua-muted)]">
            Node.js 24 or 26 with npm 11
          </p>
        </Panel>
      </section>
      <section
        id="features"
        aria-labelledby="features-title"
        className="scroll-mt-20 border-t border-[var(--ua-border)] py-12"
      >
        <h2
          id="features-title"
          className="mb-6 text-2xl font-semibold tracking-tight"
        >
          What’s included
        </h2>
        <div className="grid gap-5 sm:grid-cols-3">
          <Panel title="Demo sign-in" heading="h3">
            <p className="text-sm leading-relaxed text-[var(--ua-muted)]">
              Start a private session without an account.
            </p>
          </Panel>
          <Panel title="Account and admin access" heading="h3">
            <p className="text-sm leading-relaxed text-[var(--ua-muted)]">
              Server-side access checks protect member and operator routes.
            </p>
          </Panel>
          <Panel title="Health endpoint" heading="h3">
            <p className="text-sm leading-relaxed text-[var(--ua-muted)]">
              Send a <code>GET</code> request to{" "}
              <a className="ua-link font-semibold" href="/health">
                /health
              </a>{" "}
              to check that the app responds.
            </p>
          </Panel>
        </div>
      </section>
    </main>
  );
}
