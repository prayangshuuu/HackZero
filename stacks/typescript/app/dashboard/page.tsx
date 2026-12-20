import Link from "next/link";
import { ActionButton, ActionLink, Page, Panel } from "../../components/ui";
import { requireSession } from "../../lib/session";

const workspaceLinks: readonly (readonly [href: string, label: string])[] = [
  // Optional feature links. HackZero tooling adds and removes these entries.
  ["/dashboard/dashboards", "Role dashboards"],
  ["/dashboard/settings", "System settings"],
  ["/dashboard/audit-logs", "Audit logs"],
  ["/dashboard/support", "Support tickets"],
  ["/dashboard/billing", "Billing & plans"],
  ["/dashboard/workspace", "Workspace"],
  ["/dashboard/updates", "Files and notifications"],
  ["/dashboard/ai", "AI RAG & provider"],
  ["/dashboard/analytics", "Analytics"],
  ["/dashboard/maps", "Maps"],
  ["/dashboard/tasks", "Tasks"],
  ["/dashboard/file-tools", "File tools"],
];

export default async function Dashboard() {
  const session = await requireSession();
  return (
    <Page
      title="Dashboard"
      subtitle={
        session.role === "member"
          ? "Demo workspace with installed starter kits."
          : "Operator workspace with full platform controls."
      }
    >
      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        <aside className="rounded-3xl border border-[var(--ua-border)] bg-[var(--ua-panel)] p-4">
          <p className="mb-3 px-2 text-xs font-semibold uppercase tracking-widest opacity-60">
            Navigation
          </p>
          <nav aria-label="Workspace tools" className="grid gap-1">
            {workspaceLinks.map(([href, label]) => (
              <Link
                key={href}
                href={href}
                className="rounded-2xl px-3 py-2 text-sm font-semibold transition-colors hover:bg-[var(--ua-surface)]"
              >
                {label}
              </Link>
            ))}
          </nav>
        </aside>

        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <Panel title="Workspace" heading="h3">
              <p className="text-2xl font-bold">
                {session.role === "member" ? "Demo" : "Operator"}
              </p>
            </Panel>
            <Panel title="Installed kits" heading="h3">
              <p className="text-2xl font-bold">{workspaceLinks.length}</p>
            </Panel>
            <Panel title="API Contract" heading="h3">
              <p className="text-2xl font-bold">/api/v1</p>
            </Panel>
          </div>

          <Panel
            title={
              session.role === "member"
                ? "Demo workspace"
                : "Operator workspace"
            }
          >
            <div className="flex flex-wrap gap-3">
              {workspaceLinks.map(([href, label]) => (
                <ActionLink key={href} href={href} secondary>
                  {label}
                </ActionLink>
              ))}
            </div>
          </Panel>

          <div className="flex flex-wrap items-center gap-3">
            {session.role === "operator" && (
              <ActionLink href="/dashboard/admin">
                Operator dashboard
              </ActionLink>
            )}
            <form action="/auth/session" method="post">
              <ActionButton name="intent" value="sign-out" secondary>
                Sign out
              </ActionButton>
            </form>
          </div>
        </div>
      </div>
    </Page>
  );
}
