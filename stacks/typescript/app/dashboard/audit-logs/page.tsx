import { ActionLink, Page, Panel } from "../../../components/ui";
import { listAuditLogs } from "../../../lib/audit-logs";
import { requireSession } from "../../../lib/session";

export default async function AuditLogsPage() {
  await requireSession("operator");
  const logs = await listAuditLogs({ limit: 50 });

  return (
    <Page title="Audit Logs">
      <Panel title="Recent platform activity">
        {logs.length === 0 ? (
          <p className="text-slate-400">No audit events recorded yet.</p>
        ) : (
          <ul className="space-y-3">
            {logs.map((log) => (
              <li
                key={log.id}
                className="rounded-lg border border-slate-800 bg-slate-950 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-emerald-300">
                    {log.action}
                  </span>
                  <span className="text-xs text-slate-400">
                    {log.createdAt}
                  </span>
                </div>
                <p className="mt-1 text-sm">{log.summary}</p>
                <p className="mt-1 text-xs text-slate-400">
                  Actor: {log.actorName} ({log.actorRole}) · Resource:{" "}
                  {log.resourceType}#{log.resourceId}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Panel>
      <ActionLink href="/dashboard" secondary>
        Back to dashboard
      </ActionLink>
    </Page>
  );
}
