import Link from "next/link";
import type { ReactNode } from "react";
import { requireSession } from "../../lib/session";

const memberLinks: readonly (readonly [href: string, label: string])[] = [
  ["/dashboard/profile", "Account settings"],
  ["/dashboard/api-keys", "API keys"],
  ["/dashboard/referrals", "Referrals"],
  ["/dashboard/passkeys", "Passkeys"],
  ["/dashboard/support", "Support tickets"],
];

const staffLinks: readonly (readonly [href: string, label: string])[] = [
  ["/dashboard/settings", "System settings"],
  ["/dashboard/users", "User management"],
  ["/dashboard/help", "Help portal"],
  ["/dashboard/branding", "Branding"],
];

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const { role } = await requireSession();
  const staff = role === "operator";
  const links = staff ? [...memberLinks, ...staffLinks] : memberLinks;
  const linkStyle =
    "rounded-xl px-3 py-2 font-semibold hover:bg-[var(--ua-surface)]";

  return (
    <div className="mx-auto grid w-full max-w-[96rem] flex-1 lg:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="border-b border-[var(--ua-border)] bg-[var(--ua-panel)] px-4 py-3 lg:border-r lg:border-b-0 lg:px-5 lg:py-8">
        <nav
          aria-label="Account navigation"
          className="flex flex-wrap gap-1.5 text-sm lg:sticky lg:top-24 lg:flex-col"
        >
          <Link href="/dashboard" className={linkStyle}>
            Dashboard
          </Link>
          {staff && (
            <Link href="/dashboard/admin" className={linkStyle}>
              Admin dashboard
            </Link>
          )}
          {links.map(([href, label]) => (
            <Link key={href} href={href} className={linkStyle}>
              {label}
            </Link>
          ))}
        </nav>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
