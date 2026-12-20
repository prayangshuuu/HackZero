import { ActionButton, ActionLink, Page } from "../../components/ui";
import { requireSession } from "../../lib/session";

const workspaceLinks: readonly (readonly [href: string, label: string])[] = [
  // Optional feature links. HackZero tooling adds and removes these entries.
  ["/dashboard/dashboards", "Role dashboards"],
  ["/dashboard/settings", "System settings"],
  ["/dashboard/audit-logs", "Audit logs"],
  ["/dashboard/support", "Support tickets"],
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
    <Page title="Dashboard">
      <p>
        {session.role === "member" ? "Demo workspace" : "Operator workspace"}
      </p>
      <nav aria-label="Workspace tools" className="flex flex-wrap gap-3">
        {workspaceLinks.map(([href, label]) => (
          <ActionLink key={href} href={href} secondary>
            {label}
          </ActionLink>
        ))}
      </nav>
      {session.role === "operator" && (
        <ActionLink href="/dashboard/admin">Operator dashboard</ActionLink>
      )}
      <form action="/auth/session" method="post">
        <ActionButton name="intent" value="sign-out" secondary>
          Sign out
        </ActionButton>
      </form>
    </Page>
  );
}
