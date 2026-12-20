import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

const action =
  "inline-flex min-h-11 items-center justify-center rounded-full bg-[#FF7F50] px-5 py-2.5 text-sm font-semibold text-[#343434] transition-colors hover:bg-[#FF9771] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF7F50]";
const outlineAction =
  "inline-flex min-h-11 items-center justify-center rounded-full border border-[var(--ua-border)] bg-[var(--ua-panel)] px-5 py-2.5 text-sm font-semibold text-[var(--ua-fg)] transition-colors hover:border-[#FF7F50] hover:bg-[var(--ua-surface)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF7F50]";

export function ActionLink({
  secondary,
  ...props
}: ComponentProps<typeof Link> & { secondary?: boolean }) {
  return <Link {...props} className={secondary ? outlineAction : action} />;
}

export function ActionButton({
  secondary,
  ...props
}: ComponentProps<"button"> & { secondary?: boolean }) {
  return <button {...props} className={secondary ? outlineAction : action} />;
}

export function Page({
  children,
  title,
  subtitle,
}: {
  children: ReactNode;
  title: string;
  subtitle?: string;
}) {
  return (
    <main
      id="main"
      className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8"
    >
      <div className="rounded-3xl border border-[var(--ua-border)] bg-[var(--ua-panel)] p-6 sm:p-8">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest opacity-75">
          <span
            className="inline-block size-2 bg-[#FF7F50]"
            aria-hidden="true"
          />
          HackZero
        </p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-2 max-w-2xl text-sm opacity-75">{subtitle}</p>
        )}
      </div>
      {children}
    </main>
  );
}

export function Panel({
  children,
  title,
  heading: Heading = "h2",
}: {
  children: ReactNode;
  title: string;
  heading?: "h2" | "h3";
}) {
  return (
    <section className="space-y-4 rounded-3xl border border-[var(--ua-border)] bg-[var(--ua-panel)] p-6">
      <Heading className="text-lg font-semibold tracking-tight">
        {title}
      </Heading>
      {children}
    </section>
  );
}
