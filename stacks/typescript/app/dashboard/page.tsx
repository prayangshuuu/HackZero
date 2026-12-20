import Link from "next/link";
import { requireSession } from "../../lib/session";

export default async function Dashboard() {
  const session = await requireSession();
  return (
    <main className="mx-auto max-w-3xl space-y-6 px-6 py-16">
      <h1 className="text-4xl font-bold">Dashboard</h1>
      <p>
        {session.role === "member" ? "Demo workspace" : "Operator workspace"}
      </p>
      {session.role === "operator" && (
        <Link href="/dashboard/admin" className="text-sky-300">
          Operator dashboard
        </Link>
      )}
      <form action="/auth/session" method="post">
        <button
          name="intent"
          value="sign-out"
          className="rounded-lg border border-slate-600 px-4 py-2"
        >
          Sign out
        </button>
      </form>
    </main>
  );
}
