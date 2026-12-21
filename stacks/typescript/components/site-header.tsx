import Link from "next/link";
import { ThemeToggle } from "./theme-toggle";

export function SiteHeader({ brandName = "HackZero" }: { brandName?: string }) {
  return (
    <header className="sticky top-0 z-10 border-b border-[var(--ua-border)] bg-[var(--ua-panel)]/90 backdrop-blur-md">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-2 focus:z-20 focus:rounded-full focus:bg-[#FF7F50] focus:px-4 focus:py-2 focus:font-semibold focus:text-[#343434]"
      >
        Skip to content
      </a>
      <nav
        aria-label="Primary"
        className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-6 lg:px-8"
      >
        <Link href="/" className="text-lg font-extrabold tracking-tight">
          {brandName}
          <span
            aria-hidden="true"
            className="text-[var(--brand-accent,#FF7F50)]"
          >
            .
          </span>
        </Link>
        <div className="flex items-center gap-3 text-sm font-semibold">
          <ThemeToggle />
          <Link
            className="inline-flex min-h-10 items-center rounded-full border border-[var(--ua-border)] bg-[var(--ua-panel)] px-4 py-2 transition-colors hover:border-[#FF7F50] hover:bg-[var(--ua-surface)]"
            href="/sign-in"
          >
            Sign in
          </Link>
          <Link
            className="inline-flex min-h-10 items-center rounded-full bg-[#FF7F50] px-4 py-2 text-[#343434] transition-colors hover:bg-[#FF9771]"
            href="/dashboard"
          >
            Dashboard
          </Link>
        </div>
      </nav>
    </header>
  );
}
