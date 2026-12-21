import type { Metadata } from "next";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { SiteHeader } from "../components/site-header";
import { getBranding } from "../lib/branding";
import "./globals.css";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const branding = await getBranding();
  return { title: branding.brandName, description: branding.tagline };
}

export default async function Layout({ children }: { children: ReactNode }) {
  const branding = await getBranding();
  return (
    <html lang="en">
      <body
        className="flex min-h-dvh flex-col"
        style={{ "--brand-accent": branding.accentColor } as CSSProperties}
      >
        <SiteHeader brandName={branding.brandName} />
        <div className="flex flex-1 flex-col">{children}</div>
        <footer className="border-t border-[var(--ua-border)] py-5 text-sm text-[var(--ua-muted)]">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <Link
              href="/"
              className="font-extrabold tracking-tight text-[var(--ua-fg)]"
            >
              {branding.brandName}
              <span className="text-[var(--brand-accent,#FF7F50)]">.</span>
            </Link>
            <div className="flex flex-wrap gap-6 font-semibold">
              <Link href="/health" className="hover:underline">
                System health
              </Link>
              <Link href="/api/v1/health" className="hover:underline">
                API v1
              </Link>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
