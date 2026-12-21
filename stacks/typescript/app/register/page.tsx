import Link from "next/link";
import { ActionButton, Page, Panel } from "../../components/ui";

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; ref?: string }>;
}) {
  const { error, ref } = await searchParams;
  return (
    <Page title="Create account" subtitle="Registration">
      <Panel title="Register">
        {error && (
          <p role="alert" className="mb-3 text-sm text-red-600">
            {error}
          </p>
        )}
        <form action="/register/submit" method="post" className="grid gap-3">
          {ref && <input type="hidden" name="ref" value={ref} />}
          <label className="grid gap-1 text-sm font-semibold">
            Name
            <input
              name="name"
              type="text"
              required
              maxLength={80}
              className="rounded-xl border border-[var(--ua-border)] bg-[var(--ua-bg)] px-3 py-2"
            />
          </label>
          <label className="grid gap-1 text-sm font-semibold">
            Email
            <input
              name="email"
              type="email"
              required
              maxLength={254}
              className="rounded-xl border border-[var(--ua-border)] bg-[var(--ua-bg)] px-3 py-2"
            />
          </label>
          <label className="grid gap-1 text-sm font-semibold">
            Password
            <input
              name="password"
              type="password"
              required
              minLength={8}
              maxLength={128}
              className="rounded-xl border border-[var(--ua-border)] bg-[var(--ua-bg)] px-3 py-2"
            />
          </label>
          <ActionButton type="submit">Create account</ActionButton>
        </form>
        <p className="mt-3 text-sm">
          Already have an account?{" "}
          <Link href="/sign-in" className="underline">
            Sign in
          </Link>
        </p>
      </Panel>
    </Page>
  );
}
