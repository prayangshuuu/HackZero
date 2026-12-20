import { NextResponse } from "next/server";
import { requireApiUser } from "../../../../../lib/api-auth";
import { database } from "../../../../../lib/database";

async function safeCount(sql: string, args: (string | number)[] = []) {
  try {
    const db = database();
    const res = await db.execute({ sql, args });
    return Number(res.rows[0]?.count ?? 0);
  } catch {
    return 0;
  }
}

async function safeMaintenanceMode() {
  try {
    const db = database();
    const res = await db.execute(
      "SELECT maintenance_mode FROM system_settings WHERE id = 1",
    );
    return Boolean(res.rows[0]?.maintenance_mode ?? 0);
  } catch {
    return false;
  }
}

export async function GET(request: Request) {
  const auth = await requireApiUser(request, "admin");
  if (!auth.ok) return auth.response;

  const [open, inProgress, resolved, closed, auditEvents, maintenanceMode] =
    await Promise.all([
      safeCount(
        "SELECT COUNT(*) AS count FROM support_tickets WHERE status = 'open'",
      ),
      safeCount(
        "SELECT COUNT(*) AS count FROM support_tickets WHERE status = 'in_progress'",
      ),
      safeCount(
        "SELECT COUNT(*) AS count FROM support_tickets WHERE status = 'resolved'",
      ),
      safeCount(
        "SELECT COUNT(*) AS count FROM support_tickets WHERE status = 'closed'",
      ),
      safeCount("SELECT COUNT(*) AS count FROM audit_logs"),
      safeMaintenanceMode(),
    ]);

  return NextResponse.json({
    role: "admin",
    user: auth.user,
    summary: {
      openTickets: open + inProgress,
      auditEvents,
      maintenanceMode,
    },
    queues: {
      open,
      inProgress,
      resolved,
      closed,
    },
  });
}
