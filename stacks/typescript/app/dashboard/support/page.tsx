import { ActionButton, ActionLink, Page, Panel } from "../../../components/ui";
import { requireSession } from "../../../lib/session";
import { listSupportTickets } from "../../../lib/support-tickets";

const inputClass =
  "w-full rounded-2xl border border-[var(--ua-border)] bg-[var(--ua-bg)] px-4 py-2.5 text-sm";

export default async function SupportTicketsPage() {
  const session = await requireSession();
  const isAdmin = session.role === "operator";
  const tickets = await listSupportTickets({
    actorId: session.id,
    isAdmin,
  });

  const openCount = tickets.filter((t) => t.status === "open").length;
  const activeCount = tickets.filter((t) => t.status === "in_progress").length;
  const solvedCount = tickets.filter(
    (t) => t.status === "resolved" || t.status === "closed",
  ).length;

  return (
    <Page title="Support" subtitle="Ask us anything. We answer here.">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Panel title="Open" heading="h3">
          <p className="text-2xl font-bold">{openCount}</p>
        </Panel>
        <Panel title="In progress" heading="h3">
          <p className="text-2xl font-bold">{activeCount}</p>
        </Panel>
        <Panel title="Solved" heading="h3">
          <p className="text-2xl font-bold">{solvedCount}</p>
        </Panel>
      </div>

      <Panel title="Ask a question">
        <form
          action="/dashboard/support/manage"
          method="post"
          className="space-y-4"
        >
          <input type="hidden" name="intent" value="create" />
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="text-sm font-semibold">Subject</span>
              <input
                name="subject"
                required
                maxLength={160}
                className={inputClass}
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm font-semibold">Priority</span>
              <select
                name="priority"
                defaultValue="medium"
                className={inputClass}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </label>
          </div>
          <label className="block space-y-1.5">
            <span className="text-sm font-semibold">Description</span>
            <textarea
              name="description"
              required
              maxLength={4000}
              rows={3}
              className={inputClass}
            />
          </label>
          <ActionButton type="submit">Create ticket</ActionButton>
        </form>
      </Panel>

      <Panel title={isAdmin ? "Support queue" : "My support tickets"}>
        {tickets.length === 0 ? (
          <p className="text-sm opacity-75">
            No questions yet. Write to us above and we&apos;ll help.
          </p>
        ) : (
          <ul className="space-y-3">
            {tickets.map((ticket) => (
              <li
                key={ticket.id}
                className="space-y-2 rounded-2xl border border-[var(--ua-border)] bg-[var(--ua-bg)] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong>{ticket.subject}</strong>
                  <span className="ui-badge">
                    {ticket.status} · {ticket.priority}
                  </span>
                </div>
                <p className="text-sm opacity-80">{ticket.description}</p>
                <p className="text-xs opacity-65">
                  Requester: {ticket.requesterName} · Assigned:{" "}
                  {ticket.assignedToName ?? "Unassigned"}
                </p>
                <details>
                  <summary>Edit ticket</summary>
                  <form
                    action="/dashboard/support/manage"
                    method="post"
                    className="grid gap-2"
                  >
                    <input type="hidden" name="intent" value="edit" />
                    <input type="hidden" name="id" value={ticket.id} />
                    <label>
                      Subject{" "}
                      <input
                        name="subject"
                        defaultValue={ticket.subject}
                        maxLength={160}
                        required
                      />
                    </label>
                    <label>
                      Description{" "}
                      <textarea
                        name="description"
                        defaultValue={ticket.description}
                        maxLength={4000}
                        required
                      />
                    </label>
                    <ActionButton type="submit" secondary>
                      Save ticket
                    </ActionButton>
                  </form>
                </details>
                <form action="/dashboard/support/manage" method="post">
                  <input type="hidden" name="intent" value="delete" />
                  <input type="hidden" name="id" value={ticket.id} />
                  <ActionButton type="submit" secondary>
                    Delete ticket
                  </ActionButton>
                </form>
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
                      className="rounded-xl border border-[var(--ua-border)] bg-[var(--ua-panel)] px-3 py-1.5 text-sm"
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
                      className="rounded-xl border border-[var(--ua-border)] bg-[var(--ua-panel)] px-3 py-1.5 text-sm"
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
