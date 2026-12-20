import Link from "next/link";
import { connection } from "next/server";
import { operatorEnabled } from "../../lib/session";

export default async function SignIn({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await connection();
  const { error } = await searchParams;
  return (
    <main className="mx-auto max-w-xl space-y-6 px-6 py-16">
      <Link href="/" className="text-sky-300">
        HackZero
      </Link>
      <h1 className="text-4xl font-bold">Sign in</h1>
      <p>Start a private demo workspace without an account.</p>
      <form action="/auth/session" method="post">
        <button
          name="intent"
          value="demo"
          className="rounded-lg bg-sky-300 px-4 py-2 font-semibold text-slate-950"
        >
          Continue with demo
        </button>
      </form>
      {operatorEnabled() && (
        <form action="/auth/session" method="post" className="space-y-3">
          <label htmlFor="operator-token" className="block">
            Operator access token
          </label>
          <input
            id="operator-token"
            name="token"
            type="password"
            autoComplete="current-password"
            required
            maxLength={512}
            className="block w-full rounded-lg border border-slate-600 px-3 py-2"
          />
          {error === "credentials" && (
            <p role="alert">The operator token was not accepted.</p>
          )}
          <button
            name="intent"
            value="operator"
            className="rounded-lg border border-slate-600 px-4 py-2"
          >
            Sign in as operator
          </button>
        </form>
      )}
    </main>
  );
}
