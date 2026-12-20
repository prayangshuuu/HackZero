import { ActionLink, Panel } from "../components/ui";

export default function Home() {
  return (
    <main id="main" className="mx-auto max-w-6xl px-6">
      <section
        aria-labelledby="hero-title"
        className="grid gap-10 py-16 sm:py-24 lg:grid-cols-[1.5fr_1fr] lg:items-center"
      >
        <div className="space-y-5">
          <p className="font-mono text-sm text-emerald-300">
            TypeScript / Next.js edition
          </p>
          <h1
            id="hero-title"
            className="max-w-3xl text-5xl font-bold leading-none tracking-tight sm:text-7xl"
          >
            Build your next hack with HackZero.
          </h1>
          <p className="max-w-md text-lg leading-relaxed text-slate-300">
            Start with a Next.js workspace, a private demo, and a dashboard you
            can extend.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <ActionLink href="/sign-in">Try the demo</ActionLink>
            <ActionLink href="#features" secondary>
              Explore features
            </ActionLink>
          </div>
        </div>
        <Panel title="Run locally">
          <pre className="overflow-auto whitespace-pre-wrap rounded-xl bg-slate-950 p-4 font-mono text-sm leading-7 text-emerald-200">
            <code>{"cd stacks/typescript\nnpm ci\nnpm run dev"}</code>
          </pre>
          <p className="text-sm text-slate-300">Node.js 24 or 26 with npm 11</p>
        </Panel>
      </section>
      <section
        id="features"
        aria-labelledby="features-title"
        className="scroll-mt-8 border-t border-slate-800 py-12"
      >
        <h2
          id="features-title"
          className="mb-6 text-2xl font-semibold tracking-tight"
        >
          What’s included
        </h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <Panel title="Demo workspace" heading="h3">
            <p className="text-slate-300">
              Start a private session without an account.
            </p>
          </Panel>
          <Panel title="Role-based dashboard" heading="h3">
            <p className="text-slate-300">
              Server-side access checks protect member and operator routes.
            </p>
          </Panel>
          <Panel title="Health endpoint" heading="h3">
            <p className="text-slate-300">
              Send a <code>GET</code> request to{" "}
              <a className="text-emerald-300 underline" href="/health">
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
