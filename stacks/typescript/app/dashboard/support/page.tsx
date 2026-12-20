import { ActionButton, ActionLink, Page, Panel } from "../../../components/ui";
import { requireSession } from "../../../lib/session";
import { listSupportTickets } from "../../../lib/support-tickets";

export default async function SupportTicketsPage() {
  const session = await requireSession();
  const isAdmin = session.role === "operator";
  const tickets = await listSupportTickets({
    actorId: session.id,
    isAdmin,
  });

  return (
    <Page title="Support Tickets">
      <Panel title="Submit a support request">
        <form
          action="/dashboard/support/manage"
          method="post"
          className="space-y-4"
        >
          <input type="hidden" name="intent" value="create" />
          <label className="block space-y-1">
            <span className="text-sm text-slate-300">Subject</span>
            <input
              name="subject"
              required
              maxLength={160}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-sm text-slate-300">Description</span>
            <textarea
              name="description"
              required
              maxLength={4000}
              rows={3}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-sm text-slate-300">Priority</span>
            <select
              name="priority"
              defaultValue="medium"
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </label>
          <ActionButton type="submit">Create ticket</ActionButton>
        </form>
      </Panel>

      <Panel title={isAdmin ? "Support queue" : "My support tickets"}>
        {tickets.length === 0 ? (
          <p className="text-slate-400">No support tickets yet.</p>
        ) : (
          <ul className="space-y-4">
            {tickets.map((ticket) => (
              <li
                key={ticket.id}
                className="space-y-2 rounded-lg border border-slate-800 bg-slate-950 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong>{ticket.subject}</strong>
                  <span className="text-xs uppercase text-emerald-300">
                    {ticket.status} · {ticket.priority}
                  </span>
                </div>
                <p className="text-sm text-slate-300">{ticket.description}</p>
                <p className="text-xs text-slate-400">
                  Requester: {ticket.requesterName} · Assigned:{" "}
                  {ticket.assignedToName ?? "Unassigned"}
                </p>
                {isAdmin && (
                  <form
                    action="/dashboard/support/manage"
                    method="post"
                    className="flex flex-wrap items-center gap-2 pt-2"
                  >
                    <input type="hidden" name="intent" value="update" />
                    <input type="hidden" name="id" value={ticket.id} />
                    <select
                      name="status"
                      defaultValue={ticket.status}
                      className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-sm"
                    >
                      <option value="open">Open</option>
                      <option value="in_progress">In progress</option>
                      <option value="resolved">Resolved</option>
                      <option value="closed">Closed</option>
                    </select>
                    <input
                      name="assignedToName"
                      defaultValue={ticket.assignedToName ?? ""}
                      placeholder="Assign staff name"
                      className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-sm"
                    />
                    <ActionButton type="submit" secondary>
                      Update queue
                    </ActionButton>
                  </form>
                )}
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
