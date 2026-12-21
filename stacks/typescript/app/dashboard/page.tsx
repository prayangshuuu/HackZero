import Link from "next/link";
import { ActionButton, ActionLink, Page, Panel } from "../../components/ui";
import { requireSession } from "../../lib/session";

const accountLinks: readonly (readonly [href: string, label: string])[] = [
  ["/dashboard/profile", "Account profile"],
  ["/dashboard/api-keys", "API keys"],
  ["/dashboard/referrals", "Referrals"],
  ["/dashboard/passkeys", "Passkeys"],
  ["/dashboard/support", "Support tickets"],
  ["/dashboard/ai", "AI RAG & provider"],
];

const adminLinks: readonly (readonly [href: string, label: string])[] = [
  ["/dashboard/settings", "System settings"],
  ["/dashboard/audit-logs", "Audit logs"],
  ["/dashboard/users", "User management"],
  ["/dashboard/help", "Help portal"],
  ["/dashboard/branding", "Branding"],
];

export default async function Dashboard() {
  const session = await requireSession();
  const isAdmin = session.role === "operator";
  const links = isAdmin ? [...adminLinks, ...accountLinks] : accountLinks;

  return (
    <Page title="Dashboard" subtitle={isAdmin ? "Administrator" : "Member"}>
      {links.length > 0 && (
        <Panel title="Quick actions">
          <nav aria-label="Quick actions" className="grid gap-3 sm:grid-cols-2">
            {links.map(([href, label]) => (
              <Link
                key={href}
                href={href}
                className="flex items-center justify-between rounded-2xl border border-[var(--ua-border)] bg-[var(--ua-bg)] px-4 py-3 text-sm font-semibold hover:border-[#FF7F50]"
              >
                {label}
                <span aria-hidden="true">→</span>
              </Link>
            ))}
          </nav>
        </Panel>
      )}
      <div className="flex flex-wrap items-center gap-3">
        {isAdmin && (
          <ActionLink href="/dashboard/admin">Admin dashboard</ActionLink>
        )}
        <form action="/auth/session" method="post">
          <ActionButton name="intent" value="sign-out" secondary>
            Sign out
          </ActionButton>
        </form>
      </div>
    </Page>
  );
}
