import Link from "next/link";
import { ActionButton, Page, Panel } from "../../../components/ui";

export default async function EmailSignInPage({
  searchParams,
}: {
  searchParams: Promise<{ challenge?: string; email?: string; error?: string }>;
}) {
  const { challenge, email, error } = await searchParams;
  return (
    <Page title="Email-code sign-in" subtitle="One-time code">
      <Panel title={challenge ? "Enter 6-digit code" : "Request code"}>
        {error && (
          <p role="alert" className="mb-3 text-sm text-red-600">
            {error}
          </p>
        )}
        {!challenge ? (
          <form
            action="/sign-in/code/submit"
            method="post"
            className="grid gap-3"
          >
            <input type="hidden" name="intent" value="request" />
            <label className="grid gap-1 text-sm font-semibold">
              Email address
              <input
                name="email"
                type="email"
                required
                className="rounded-xl border border-[var(--ua-border)] bg-[var(--ua-bg)] px-3 py-2"
              />
            </label>
            <ActionButton type="submit">Send sign-in code</ActionButton>
          </form>
        ) : (
          <form
            action="/sign-in/code/submit"
            method="post"
            className="grid gap-3"
          >
            <input type="hidden" name="intent" value="verify" />
            <input type="hidden" name="challenge" value={challenge} />
            <input type="hidden" name="email" value={email ?? ""} />
            <label className="grid gap-1 text-sm font-semibold">
              6-digit code
              <input
                name="code"
                type="text"
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                className="rounded-xl border border-[var(--ua-border)] bg-[var(--ua-bg)] px-3 py-2"
              />
            </label>
            <ActionButton type="submit">Verify and sign in</ActionButton>
          </form>
        )}
        <p className="mt-3 text-sm">
          <Link href="/sign-in" className="underline">
            Back to sign-in
          </Link>
        </p>
      </Panel>
    </Page>
  );
}
