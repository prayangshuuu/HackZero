import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="border-b border-[var(--ua-border)] bg-[var(--ua-panel)]">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-10 focus:rounded-full focus:bg-[#FF7F50] focus:px-3 focus:py-2 focus:text-[#343434]"
      >
        Skip to content
      </a>
      <nav
        aria-label="Primary"
        className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-3"
      >
        <Link href="/" className="text-lg font-bold tracking-tight">
          HackZero
          <span aria-hidden="true" className="text-[#FF7F50]">
            .
          </span>
        </Link>
        <div className="flex items-center gap-5 text-sm font-semibold">
          <Link className="opacity-80 hover:opacity-100" href="/#features">
            Features
          </Link>
          <Link
            className="rounded-full bg-[#FF7F50] px-4 py-1.5 text-[#343434] transition-colors hover:bg-[#FF9771]"
            href="/dashboard"
          >
            Dashboard
          </Link>
        </div>
      </nav>
    </header>
  );
}
