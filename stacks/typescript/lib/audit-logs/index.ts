import "server-only";
import { randomUUID } from "node:crypto";
import { withSchema } from "../database";

export interface AuditLog {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: "admin" | "user";
  action: string;
  resourceType: string;
  resourceId: string;
  summary: string;
  changes: Record<string, unknown>;
  createdAt: string;
}

const ensureAuditSchema = withSchema([
  `CREATE TABLE IF NOT EXISTS audit_logs (
    id TEXT PRIMARY KEY,
    actor_id TEXT NOT NULL,
    actor_name TEXT NOT NULL,
    actor_role TEXT NOT NULL,
    action TEXT NOT NULL,
    resource_type TEXT NOT NULL,
    resource_id TEXT NOT NULL,
    summary TEXT NOT NULL,
    changes_json TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL
  )`,
  "CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs (created_at DESC)",
]);

function mapRow(row: Record<string, unknown>): AuditLog {
  let changes: Record<string, unknown> = {};
  try {
    const parsed = JSON.parse(String(row.changes_json ?? "{}")) as unknown;
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      !Array.isArray(parsed)
    ) {
      changes = parsed as Record<string, unknown>;
    }
  } catch {
    changes = {};
  }
  return {
    id: String(row.id),
    actorId: String(row.actor_id),
    actorName: String(row.actor_name),
    actorRole: row.actor_role === "admin" ? "admin" : "user",
    action: String(row.action),
    resourceType: String(row.resource_type),
    resourceId: String(row.resource_id),
    summary: String(row.summary),
    changes,
    createdAt: String(row.created_at),
  };
}

export async function recordAuditLog(entry: {
  actorId: string;
  actorName: string;
  actorRole: "admin" | "user";
  action: string;
  resourceType: string;
  resourceId: string;
  summary: string;
  changes?: Record<string, unknown>;
}): Promise<AuditLog> {
  const db = await ensureAuditSchema();
  const id = randomUUID();
  const createdAt = new Date().toISOString();
  const changes = entry.changes ?? {};
  await db.execute({
    sql: `INSERT INTO audit_logs (
      id, actor_id, actor_name, actor_role, action, resource_type, resource_id, summary, changes_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      id,
      entry.actorId,
      entry.actorName,
      entry.actorRole,
      entry.action,
      entry.resourceType,
      entry.resourceId,
      entry.summary,
      JSON.stringify(changes),
      createdAt,
    ],
  });
  return {
    id,
    actorId: entry.actorId,
    actorName: entry.actorName,
    actorRole: entry.actorRole,
    action: entry.action,
    resourceType: entry.resourceType,
    resourceId: entry.resourceId,
    summary: entry.summary,
    changes,
    createdAt,
  };
}

export async function listAuditLogs(filters?: {
  action?: string;
  resourceType?: string;
  limit?: number;
}): Promise<AuditLog[]> {
  const db = await ensureAuditSchema();
  const where: string[] = [];
  const args: (string | number)[] = [];
  if (filters?.action) {
    where.push("action = ?");
    args.push(filters.action);
  }
  if (filters?.resourceType) {
    where.push("resource_type = ?");
    args.push(filters.resourceType);
  }
  const limit = Math.min(Math.max(filters?.limit ?? 50, 1), 100);
  args.push(limit);
  const clause = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";
  const res = await db.execute({
    sql: `SELECT * FROM audit_logs ${clause} ORDER BY created_at DESC LIMIT ?`,
    args,
  });
  return res.rows.map((row) => mapRow(row as Record<string, unknown>));
}

export async function getAuditLog(id: string): Promise<AuditLog | null> {
  const db = await ensureAuditSchema();
  const res = await db.execute({
    sql: "SELECT * FROM audit_logs WHERE id = ?",
    args: [id],
  });
  if (res.rows.length === 0) return null;
  return mapRow(res.rows[0] as Record<string, unknown>);
}
