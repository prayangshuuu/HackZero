import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="border-b border-slate-800">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-10 focus:rounded focus:bg-emerald-300 focus:p-2 focus:text-slate-950"
      >
        Skip to content
      </a>
      <nav
        aria-label="Primary"
        className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-3"
      >
        <Link href="/" className="font-bold tracking-tight">
          HackZero
          <span aria-hidden="true" className="text-emerald-300">
            .
          </span>
        </Link>
        <div className="flex items-center gap-5 text-sm font-medium">
          <Link className="text-slate-300 hover:text-white" href="/#features">
            Features
          </Link>
          <Link
            className="text-emerald-300 hover:text-emerald-200"
            href="/dashboard"
          >
            Dashboard
          </Link>
        </div>
      </nav>
    </header>
  );
}
