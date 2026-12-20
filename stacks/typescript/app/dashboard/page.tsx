import Link from "next/link";
import { ActionButton, ActionLink, Page } from "../../components/ui";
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
  const isAdmin = session.role === "operator";

  return (
    <Page
      title={`Welcome back, ${isAdmin ? "Operator" : "Demo Member"}`}
      subtitle={
        isAdmin
          ? "Workspace, settings, billing and platform controls, in one place."
          : "Your workspace, kits, billing and help, in one place."
      }
    >
      {/* Stat Cards */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3 lg:gap-6">
        <div className="ui-card flex flex-col justify-between p-6">
          <div>
            <div className="mb-5 flex items-center justify-between">
              <div className="flex size-12 items-center justify-center rounded-xl border border-[var(--ua-border)] bg-[var(--ua-surface)] font-bold">
                #
              </div>
              <span className="text-xs font-bold uppercase tracking-wide opacity-70">
                Installed Kits
              </span>
            </div>
            <p className="text-2xl font-bold tracking-tight">
              {workspaceLinks.length}
            </p>
          </div>
          <div className="mt-6 flex items-center justify-between border-t border-[var(--ua-border)] pt-4 text-xs sm:text-sm">
            <span className="opacity-65">Active starter modules</span>
            <span className="font-semibold text-[#FF7F50]">Ready</span>
          </div>
        </div>

        <div className="ui-card flex flex-col justify-between p-6">
          <div>
            <div className="mb-5 flex items-center justify-between">
              <div className="flex size-12 items-center justify-center rounded-xl border border-[var(--ua-border)] bg-[var(--ua-surface)] font-bold">
                @
              </div>
              <span className="text-xs font-bold uppercase tracking-wide opacity-70">
                {isAdmin ? "Platform Role" : "Demo workspace"}
              </span>
            </div>
            <div className="flex items-baseline gap-3">
              <p className="text-2xl font-bold tracking-tight">
                {isAdmin ? "Operator" : "Member"}
              </p>
              <span className="ui-badge">Active</span>
            </div>
          </div>
          <div className="mt-6 flex items-center justify-between border-t border-[var(--ua-border)] pt-4 text-xs sm:text-sm">
            <span className="opacity-65">
              {isAdmin ? "Operator workspace" : "Server-verified session"}
            </span>
            {isAdmin && (
              <Link
                href="/dashboard/admin"
                className="font-semibold text-[#FF7F50] hover:underline"
              >
                Operator view →
              </Link>
            )}
          </div>
        </div>

        <div className="ui-card flex flex-col justify-between p-6">
          <div>
            <div className="mb-5 flex items-center justify-between">
              <div className="flex size-12 items-center justify-center rounded-xl border border-[var(--ua-border)] bg-[var(--ua-surface)] font-bold">
                API
              </div>
              <span className="text-xs font-bold uppercase tracking-wide opacity-70">
                REST Contract
              </span>
            </div>
            <p className="text-2xl font-bold tracking-tight">/api/v1</p>
          </div>
          <div className="mt-6 flex items-center justify-between border-t border-[var(--ua-border)] pt-4 text-xs sm:text-sm">
            <span className="opacity-65">Synced across all stacks</span>
            <Link
              href="/api/v1/health"
              className="font-semibold text-[#FF7F50] hover:underline"
            >
              Health →
            </Link>
          </div>
        </div>
      </div>

      {/* Bottom Grid */}
      <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-2 lg:gap-8">
        <section className="ui-card flex flex-col justify-between p-6">
          <div>
            <div className="mb-6 flex items-center justify-between border-b border-[var(--ua-border)] pb-4">
              <div>
                <h2 className="text-lg font-bold tracking-tight">
                  Quick actions
                </h2>
                <p className="mt-0.5 text-xs opacity-65 sm:text-sm">
                  Common tasks for daily operations
                </p>
              </div>
              <span className="ui-badge hidden sm:inline-flex">Shortcuts</span>
            </div>
            <nav
              aria-label="Workspace tools"
              className="grid grid-cols-1 gap-3 sm:grid-cols-2"
            >
              {workspaceLinks.slice(0, 6).map(([href, label]) => (
                <Link
                  key={href}
                  href={href}
                  className="flex items-center justify-between rounded-2xl border border-[var(--ua-border)] bg-[var(--ua-bg)] px-4 py-3 text-sm font-semibold transition-colors hover:border-[#FF7F50] hover:bg-[var(--ua-surface)]"
                >
                  <span>{label}</span>
                  <span aria-hidden="true">→</span>
                </Link>
              ))}
            </nav>
          </div>
        </section>

        <section className="ui-card flex flex-col justify-between p-6">
          <div>
            <div className="mb-6 flex items-center justify-between border-b border-[var(--ua-border)] pb-4">
              <div>
                <h2 className="text-lg font-bold tracking-tight">Management</h2>
                <p className="mt-0.5 text-xs opacity-65 sm:text-sm">
                  Installed modules and workspace tools
                </p>
              </div>
              <span className="ui-badge hidden sm:inline-flex">Workspace</span>
            </div>
            <div className="space-y-2.5">
              {workspaceLinks.slice(6).map(([href, label]) => (
                <Link
                  key={href}
                  href={href}
                  className="flex items-center justify-between rounded-2xl border border-[var(--ua-border)] bg-[var(--ua-bg)] px-4 py-3 text-sm font-semibold transition-colors hover:border-[#FF7F50] hover:bg-[var(--ua-surface)]"
                >
                  <span>{label}</span>
                  <span aria-hidden="true">→</span>
                </Link>
              ))}
              {workspaceLinks.length <= 6 && (
                <p className="text-sm opacity-65">
                  All installed kits are listed in Quick actions.
                </p>
              )}
            </div>
          </div>
        </section>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {isAdmin && (
          <ActionLink href="/dashboard/admin">Operator dashboard</ActionLink>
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
