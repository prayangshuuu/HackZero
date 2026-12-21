import "server-only";
import { randomUUID } from "node:crypto";
import { withSchema } from "../database";

export type TicketStatus = "open" | "in_progress" | "resolved" | "closed";
export type TicketPriority = "low" | "medium" | "high" | "urgent";

export interface SupportTicket {
  id: string;
  subject: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  requesterId: string;
  requesterName: string;
  assignedToId: string | null;
  assignedToName: string | null;
  staffNotes: string;
  createdAt: string;
  updatedAt: string;
}

const ensureTicketsSchema = withSchema([
  `CREATE TABLE IF NOT EXISTS support_tickets (
    id TEXT PRIMARY KEY,
    subject TEXT NOT NULL,
    description TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'open',
    priority TEXT NOT NULL DEFAULT 'medium',
    requester_id TEXT NOT NULL,
    requester_name TEXT NOT NULL,
    assigned_to_id TEXT,
    assigned_to_name TEXT,
    staff_notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  "CREATE INDEX IF NOT EXISTS idx_support_tickets_status ON support_tickets (status, updated_at DESC)",
]);

function mapRow(row: Record<string, unknown>): SupportTicket {
  return {
    id: String(row.id),
    subject: String(row.subject),
    description: String(row.description),
    status: String(row.status) as TicketStatus,
    priority: String(row.priority) as TicketPriority,
    requesterId: String(row.requester_id),
    requesterName: String(row.requester_name),
    assignedToId:
      row.assigned_to_id === null || row.assigned_to_id === undefined
        ? null
        : String(row.assigned_to_id),
    assignedToName:
      row.assigned_to_name === null || row.assigned_to_name === undefined
        ? null
        : String(row.assigned_to_name),
    staffNotes: String(row.staff_notes ?? ""),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

async function tryAudit(
  actor: { id: string; name: string; role: "admin" | "user" },
  action: string,
  ticketId: string,
  summary: string,
  changes: Record<string, unknown>,
) {
  try {
    const db = await ensureTicketsSchema();
    await db.execute({
      sql: `INSERT INTO audit_logs (
        id, actor_id, actor_name, actor_role, action, resource_type, resource_id, summary, changes_json, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        randomUUID(),
        actor.id,
        actor.name,
        actor.role,
        action,
        "support_ticket",
        ticketId,
        summary,
        JSON.stringify(changes),
        new Date().toISOString(),
      ],
    });
  } catch {
    // audit-logs kit may not be installed
  }
}

export async function listSupportTickets(options: {
  actorId: string;
  isAdmin: boolean;
  status?: TicketStatus;
}): Promise<SupportTicket[]> {
  const db = await ensureTicketsSchema();
  const where: string[] = [];
  const args: string[] = [];
  if (!options.isAdmin) {
    where.push("requester_id = ?");
    args.push(options.actorId);
  }
  if (options.status) {
    where.push("status = ?");
    args.push(options.status);
  }
  const clause = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";
  const res = await db.execute({
    sql: `SELECT * FROM support_tickets ${clause} ORDER BY updated_at DESC`,
    args,
  });
  return res.rows.map((row) => mapRow(row as Record<string, unknown>));
}

export async function getSupportTicket(
  id: string,
): Promise<SupportTicket | null> {
  const db = await ensureTicketsSchema();
  const res = await db.execute({
    sql: "SELECT * FROM support_tickets WHERE id = ?",
    args: [id],
  });
  if (res.rows.length === 0) return null;
  return mapRow(res.rows[0] as Record<string, unknown>);
}

export async function createSupportTicket(input: {
  subject: string;
  description: string;
  priority?: TicketPriority;
  actor: { id: string; name: string; role: "admin" | "user" };
}): Promise<SupportTicket> {
  const db = await ensureTicketsSchema();
  const id = randomUUID();
  const now = new Date().toISOString();
  const priority = input.priority ?? "medium";
  await db.execute({
    sql: `INSERT INTO support_tickets (
      id, subject, description, status, priority, requester_id, requester_name,
      assigned_to_id, assigned_to_name, staff_notes, created_at, updated_at
    ) VALUES (?, ?, ?, 'open', ?, ?, ?, NULL, NULL, '', ?, ?)`,
    args: [
      id,
      input.subject,
      input.description,
      priority,
      input.actor.id,
      input.actor.name,
      now,
      now,
    ],
  });
  await tryAudit(
    input.actor,
    "ticket.created",
    id,
    `Created support ticket: ${input.subject}`,
    { priority },
  );
  return {
    id,
    subject: input.subject,
    description: input.description,
    status: "open",
    priority,
    requesterId: input.actor.id,
    requesterName: input.actor.name,
    assignedToId: null,
    assignedToName: null,
    staffNotes: "",
    createdAt: now,
    updatedAt: now,
  };
}

export async function updateSupportTicket(
  ticket: SupportTicket,
  patch: {
    subject?: string;
    description?: string;
    status?: TicketStatus;
    priority?: TicketPriority;
    assignedToId?: string | null;
    assignedToName?: string | null;
    staffNotes?: string;
  },
  actor: { id: string; name: string; role: "admin" | "user" },
): Promise<SupportTicket> {
  const db = await ensureTicketsSchema();
  const now = new Date().toISOString();
  const next: SupportTicket = {
    ...ticket,
    subject: patch.subject ?? ticket.subject,
    description: patch.description ?? ticket.description,
    status: patch.status ?? ticket.status,
    priority: patch.priority ?? ticket.priority,
    assignedToId:
      patch.assignedToId !== undefined
        ? patch.assignedToId
        : ticket.assignedToId,
    assignedToName:
      patch.assignedToName !== undefined
        ? patch.assignedToName
        : ticket.assignedToName,
    staffNotes: patch.staffNotes ?? ticket.staffNotes,
    updatedAt: now,
  };
  await db.execute({
    sql: `UPDATE support_tickets SET
      subject = ?, description = ?, status = ?, priority = ?,
      assigned_to_id = ?, assigned_to_name = ?, staff_notes = ?, updated_at = ?
      WHERE id = ?`,
    args: [
      next.subject,
      next.description,
      next.status,
      next.priority,
      next.assignedToId,
      next.assignedToName,
      next.staffNotes,
      next.updatedAt,
      ticket.id,
    ],
  });
  await tryAudit(
    actor,
    "ticket.updated",
    ticket.id,
    `Updated support ticket: ${next.subject}`,
    patch as Record<string, unknown>,
  );
  return next;
}

export async function deleteSupportTicket(
  ticket: SupportTicket,
  actor: { id: string; name: string; role: "admin" | "user" },
) {
  const db = await ensureTicketsSchema();
  const removed = await db.execute({
    sql: "DELETE FROM support_tickets WHERE id = ? AND (? = 'admin' OR requester_id = ?)",
    args: [ticket.id, actor.role, actor.id],
  });
  if (!removed.rowsAffected) return false;
  await tryAudit(
    actor,
    "ticket.deleted",
    ticket.id,
    "Deleted support ticket",
    {},
  );
  return true;
}
