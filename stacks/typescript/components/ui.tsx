import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

const action =
  "inline-flex min-h-11 items-center justify-center rounded-lg bg-emerald-300 px-5 py-2.5 font-semibold text-slate-950 transition-colors hover:bg-emerald-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-300";
const outlineAction =
  "inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-600 px-5 py-2.5 font-semibold text-slate-100 transition-colors hover:border-slate-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-300";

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
}: {
  children: ReactNode;
  title: string;
}) {
  return (
    <main id="main" className="mx-auto max-w-6xl space-y-8 px-6 py-14 sm:py-20">
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">{title}</h1>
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
    <section className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
      <Heading className="text-lg font-semibold">{title}</Heading>
      {children}
    </section>
  );
}
