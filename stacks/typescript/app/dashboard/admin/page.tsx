import Link from "next/link";
import { requireSession } from "../../../lib/session";

export default async function OperatorDashboard() {
  await requireSession("operator");
  return (
    <main className="mx-auto max-w-3xl space-y-4 px-6 py-16">
      <Link href="/dashboard" className="text-sky-300">
        Dashboard
      </Link>
      <h1 className="text-4xl font-bold">Operator dashboard</h1>
      <p>Access is limited to the configured operator.</p>
    </main>
  );
}
