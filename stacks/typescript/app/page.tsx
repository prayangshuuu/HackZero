import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center gap-4 px-6">
      <h1 className="text-5xl font-bold sm:text-7xl">HackZero</h1>
      <p className="text-xl text-slate-300">TypeScript / Next.js edition</p>
      <Link href="/sign-in" className="text-sky-300 underline">
        Open dashboard
      </Link>
    </main>
  );
}
