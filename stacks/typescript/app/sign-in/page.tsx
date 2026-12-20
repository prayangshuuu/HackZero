import { ActionButton, Page, Panel } from "../../components/ui";
import { connection } from "next/server";
import { operatorEnabled, sessionConfigurationReady } from "../../lib/session";

export default async function SignIn({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await connection();
  const { error } = await searchParams;
  if (!sessionConfigurationReady()) {
    return (
      <Page title="Sign in">
        <Panel title="Session setup required">
          <p className="text-sm opacity-80">
            Workspace sign-in is unavailable until the host configures sessions.
          </p>
        </Panel>
      </Page>
    );
  }
  return (
    <main
      id="main"
      className="mx-auto grid max-w-7xl flex-1 items-stretch gap-6 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:px-8"
    >
      <div className="flex lg:col-span-5">
        <section className="flex w-full flex-col justify-between rounded-3xl border border-[var(--ua-border)] bg-[var(--ua-panel)] p-6 sm:p-8 lg:min-h-[560px]">
          <div className="space-y-6">
            <div>
              <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest opacity-75">
                <span
                  className="inline-block size-2 bg-[#FF7F50]"
                  aria-hidden="true"
                />
                Your account
              </p>
              <h1 className="mt-4 text-3xl font-bold tracking-tight">
                Sign in
              </h1>
              <p className="mt-2 text-sm opacity-75">
                Start a private demo workspace or sign in as an operator.
              </p>
            </div>

            <form action="/auth/session" method="post">
              <ActionButton name="intent" value="demo" className="w-full">
                Continue with demo
              </ActionButton>
            </form>

            {operatorEnabled() && (
              <>
                <div className="flex items-center gap-4 text-xs opacity-70">
                  <span className="h-px flex-1 bg-[var(--ua-border)]" />
                  or operator access
                  <span className="h-px flex-1 bg-[var(--ua-border)]" />
                </div>

                <form
                  action="/auth/session"
                  method="post"
                  className="space-y-4"
                >
                  <div>
                    <label
                      htmlFor="operator-token"
                      className="mb-1.5 block text-sm font-semibold"
                    >
                      Operator access token
                    </label>
                    <input
                      id="operator-token"
                      name="token"
                      type="password"
                      autoComplete="current-password"
                      required
                      maxLength={512}
                      className="block w-full rounded-2xl border border-[var(--ua-border)] bg-[var(--ua-bg)] px-4 py-3 text-sm"
                    />
                  </div>
                  {error === "credentials" && (
                    <p
                      role="alert"
                      className="rounded-2xl bg-[#FFE0D2] px-3.5 py-2.5 text-xs font-semibold text-[#343434]"
                    >
                      The operator token was not accepted.
                    </p>
                  )}
                  <ActionButton name="intent" value="operator" secondary>
                    Sign in as operator
                  </ActionButton>
                </form>
              </>
            )}
          </div>
          <div className="mt-8 border-t border-[var(--ua-border)] pt-6">
            <p className="ua-label opacity-80">Demo accounts</p>
            <p className="mt-1 text-xs opacity-75">
              Pick one to sign in instantly.
            </p>
            <div className="mt-3 grid gap-2">
              <form action="/auth/session" method="post">
                <button
                  type="submit"
                  name="intent"
                  value="demo"
                  className="flex h-12 w-full items-center justify-between gap-3 rounded-2xl border border-[var(--ua-border)] bg-[var(--ua-bg)] px-4 text-left text-sm transition-colors hover:border-[#FF7F50] hover:bg-[var(--ua-surface)]"
                >
                  <span className="font-semibold">Demo Member</span>
                  <span className="text-xs opacity-75">
                    member@demo.local →
                  </span>
                </button>
              </form>
            </div>
            <p className="mt-4 text-xs opacity-60">
              Free-tier-first · Server-verified sessions
            </p>
          </div>
        </section>
      </div>

      <aside className="hidden flex-col justify-between rounded-3xl bg-[#343434] p-8 text-[#FFF8F3] lg:col-span-7 lg:flex">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-widest text-[#FF7F50]">
            HackZero Workspace
          </span>
          <div className="flex items-end gap-1.5 h-6" aria-hidden="true">
            <span className="w-1.5 h-3 rounded-full bg-[#FF7F50]" />
            <span className="w-1.5 h-6 rounded-full bg-[#FF7F50]" />
            <span className="w-1.5 h-4 rounded-full bg-[#FF7F50]" />
            <span className="w-1.5 h-5 rounded-full bg-[#FF7F50]" />
          </div>
        </div>
        <div className="space-y-4">
          <h2 className="text-3xl font-bold tracking-tight">
            Ship any MVP from one modular boilerplate.
          </h2>
          <p className="max-w-lg text-sm text-[#FFF8F3]/80">
            Role-based dashboards, system settings, billing, audit logs, support
            tickets, and configurable AI RAG — synced across TypeScript, Django,
            Laravel, and Flutter.
          </p>
        </div>
        <div className="grid grid-cols-3 gap-4 border-t border-[#FFF8F3]/15 pt-6 text-xs">
          <div>
            <p className="font-bold text-[#FF7F50]">4 Stacks</p>
            <p className="mt-1 text-[#FFF8F3]/70">
              TS · Django · Laravel · Flutter
            </p>
          </div>
          <div>
            <p className="font-bold text-[#FF7F50]">/api/v1</p>
            <p className="mt-1 text-[#FFF8F3]/70">Shared OpenAPI contract</p>
          </div>
          <div>
            <p className="font-bold text-[#FF7F50]">CLI Kits</p>
            <p className="mt-1 text-[#FFF8F3]/70">
              Install &amp; remove cleanly
            </p>
          </div>
        </div>
      </aside>
    </main>
  );
}
