import { ActionButton, Page, Panel } from "../../components/ui";
import { connection } from "next/server";
import { operatorEnabled, sessionConfigurationReady } from "../../lib/session";

const stackTiles: readonly (readonly [title: string, subtitle: string])[] = [
  ["TypeScript", "Next.js"],
  ["Python", "Django"],
  ["PHP", "Laravel"],
  ["Mobile", "Flutter"],
  ["REST API", "/api/v1"],
  ["CLI Kits", "Modular"],
];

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
            Sign-in is unavailable until the host configures sessions.
          </p>
        </Panel>
      </Page>
    );
  }
  return (
    <main
      id="main"
      className="mx-auto grid w-full max-w-7xl flex-1 items-start gap-6 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:px-8"
    >
      <div className="flex lg:col-span-5">
        <section className="flex w-full flex-col justify-between rounded-3xl border border-[var(--ua-border)] bg-[var(--ua-panel)] p-6 sm:p-8 lg:min-h-[40rem]">
          <div className="space-y-6">
            <div>
              <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] opacity-80">
                <span
                  className="inline-block size-2 bg-[#FF7F50]"
                  aria-hidden="true"
                />
                Your account
              </p>
              <h1 className="mt-4 text-3xl font-semibold tracking-tight">
                Sign in
              </h1>
              <p className="mt-2 text-sm opacity-80">
                Start a private demo session or sign in as an admin.
              </p>
            </div>

            <form action="/auth/session" method="post">
              <ActionButton name="intent" value="demo" className="w-full">
                Continue with demo
              </ActionButton>
            </form>
            {error === "credentials" && (
              <p role="alert">The credentials were not accepted.</p>
            )}
            <form action="/auth/session" method="post" className="space-y-3">
              <input type="hidden" name="intent" value="password" />
              <label className="block">
                Email{" "}
                <input
                  name="email"
                  type="email"
                  autoComplete="username"
                  required
                  maxLength={254}
                />
              </label>
              <label className="block">
                Password{" "}
                <input
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  maxLength={128}
                />
              </label>
              <ActionButton type="submit">Sign in</ActionButton>
            </form>
            <div className="flex flex-wrap gap-3 text-sm">
              <a href="/register" className="underline">
                Create account
              </a>
              <a href="/sign-in/code" className="underline">
                Sign in with email code
              </a>
              <button
                type="button"
                id="passkey-signin-btn"
                className="underline"
              >
                Sign in with passkey
              </button>
            </div>
            <script src="/passkeys.js" defer />

            {operatorEnabled() && (
              <>
                <div className="flex items-center gap-4 text-xs opacity-75">
                  <span className="h-px flex-1 bg-[var(--ua-border)]" />
                  or admin access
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
                      Admin access token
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
                      The admin token was not accepted.
                    </p>
                  )}
                  <ActionButton name="intent" value="operator" secondary>
                    Sign in as admin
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
                  className="flex h-12 w-full items-center justify-between gap-3 rounded-3xl border border-[var(--ua-border)] bg-[var(--ua-panel)] px-4 text-left text-sm transition-colors hover:border-[#FF7F50] hover:bg-[var(--ua-surface)]"
                >
                  <span className="font-semibold">Demo Member</span>
                  <span className="text-xs opacity-75">
                    member@demo.local →
                  </span>
                </button>
              </form>
            </div>
          </div>
        </section>
      </div>

      <aside className="relative isolate hidden overflow-hidden rounded-3xl border border-[#343434] bg-[#343434] p-8 text-[#FFF8F3] lg:sticky lg:top-24 lg:col-span-7 lg:flex lg:min-h-[min(40rem,calc(100dvh-7.5rem))] lg:flex-col lg:justify-between">
        <svg
          className="pointer-events-none absolute -bottom-[19%] -right-[9%] h-[90%] w-auto text-[#FF7F50]"
          viewBox="28 8 344 394"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M60 40 V230 A140 140 0 0 0 340 230 V40"
            stroke="currentColor"
            strokeWidth="64"
            strokeLinecap="round"
          />
        </svg>
        <div className="relative z-10">
          <div className="flex items-center justify-between">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#FF7F50]">
              <span
                className="inline-block size-2 bg-[#FF7F50]"
                aria-hidden="true"
              />
              HackZero
            </p>
            <span
              className="inline-block size-4 bg-[#FF7F50]"
              aria-hidden="true"
            />
          </div>
          <h2 className="mt-4 text-3xl font-semibold leading-tight tracking-tight">
            Ship any MVP from one modular boilerplate.
          </h2>
          <p className="mt-3 max-w-[38ch] text-[#FFF8F3]/80">
            Install account settings, admin tools, and support as your app needs
            them.
          </p>
        </div>

        <div
          className="relative z-10 mt-8 w-full max-w-[26rem] overflow-hidden rounded-3xl bg-[#FFF8F3] text-[#343434]"
          aria-hidden="true"
        >
          <ul className="grid grid-cols-3">
            {stackTiles.map(([title, subtitle], idx) => (
              <li
                key={title}
                className={`flex min-h-[4.5rem] flex-col justify-center gap-0.5 px-4 py-3 transition-colors hover:bg-[#FFE0D2] ${
                  idx % 3 !== 2 ? "border-r border-[#343434]/10" : ""
                } ${idx < 3 ? "border-b border-[#343434]/10" : ""}`}
              >
                <strong className="text-sm leading-tight">{title}</strong>
                <span className="text-xs font-semibold opacity-70">
                  {subtitle}
                </span>
              </li>
            ))}
          </ul>
          <p className="flex min-h-11 items-center gap-2 border-t border-[#343434]/10 px-5 text-xs font-semibold">
            <span
              className="inline-block size-1.5 bg-[#FF7F50]"
              aria-hidden="true"
            />
            Free-tier-first · Server-verified sessions
          </p>
        </div>
      </aside>
    </main>
  );
}
