import { ActionLink, Page, Panel } from "../../../components/ui";
import { database } from "../../../lib/database";
import { requireSession } from "../../../lib/session";

async function safeCount(sql: string, args: (string | number)[] = []) {
  try {
    const res = await database().execute({ sql, args });
    return Number(res.rows[0]?.count ?? 0);
  } catch {
    return 0;
  }
}

export default async function RoleDashboardsPage() {
  const session = await requireSession();
  const isAdmin = session.role === "operator";

  const [myProjects, myTasks, myOpenTickets] = await Promise.all([
    safeCount(
      "SELECT COUNT(*) AS count FROM workspace_projects WHERE owner = ?",
      [session.id],
    ),
    safeCount("SELECT COUNT(*) AS count FROM workspace_tasks WHERE owner = ?", [
      session.id,
    ]),
    safeCount(
      "SELECT COUNT(*) AS count FROM support_tickets WHERE requester_id = ? AND status IN ('open', 'in_progress')",
      [session.id],
    ),
  ]);

  const [allOpenTickets, auditEvents] = isAdmin
    ? await Promise.all([
        safeCount(
          "SELECT COUNT(*) AS count FROM support_tickets WHERE status IN ('open', 'in_progress')",
        ),
        safeCount("SELECT COUNT(*) AS count FROM audit_logs"),
      ])
    : [0, 0];

  return (
    <Page title="Role-Based Dashboards">
      <Panel title="User Dashboard">
        <p>
          Signed in as{" "}
          <strong>{isAdmin ? "Operator (admin)" : "Demo Member (user)"}</strong>
          .
        </p>
        <ul className="list-disc pl-5">
          <li>My projects: {myProjects}</li>
          <li>My tasks: {myTasks}</li>
          <li>My open support tickets: {myOpenTickets}</li>
        </ul>
      </Panel>

      {isAdmin && (
        <Panel title="Admin Dashboard">
          <p>Platform-wide operational overview for staff and operators.</p>
          <ul className="list-disc pl-5">
            <li>Open &amp; in-progress support queue: {allOpenTickets}</li>
            <li>Recorded audit events: {auditEvents}</li>
          </ul>
          <div className="flex flex-wrap gap-3 pt-2">
            <ActionLink href="/dashboard/admin" secondary>
              Operator console
            </ActionLink>
          </div>
        </Panel>
      )}

      <ActionLink href="/dashboard" secondary>
        Back to dashboard
      </ActionLink>
    </Page>
  );
}
