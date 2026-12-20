import { NextResponse } from "next/server";
import { requireApiUser } from "../../../../../lib/api-auth";
import { database } from "../../../../../lib/database";

async function safeCount(sql: string, args: (string | number)[]) {
  try {
    const db = database();
    const res = await db.execute({ sql, args });
    return Number(res.rows[0]?.count ?? 0);
  } catch {
    return 0;
  }
}

export async function GET(request: Request) {
  const auth = await requireApiUser(request);
  if (!auth.ok) return auth.response;
  const uid = auth.user.id;
  const [projects, tasks, openTickets, unreadNotifications] = await Promise.all(
    [
      safeCount(
        "SELECT COUNT(*) AS count FROM workspace_projects WHERE owner = ?",
        [uid],
      ),
      safeCount(
        "SELECT COUNT(*) AS count FROM workspace_tasks WHERE owner = ?",
        [uid],
      ),
      safeCount(
        "SELECT COUNT(*) AS count FROM support_tickets WHERE requester_id = ? AND status IN ('open', 'in_progress')",
        [uid],
      ),
      safeCount(
        "SELECT COUNT(*) AS count FROM workspace_updates WHERE owner = ? AND seen = 0",
        [uid],
      ),
    ],
  );

  return NextResponse.json({
    role: auth.user.role,
    user: auth.user,
    summary: {
      projects,
      tasks,
      openTickets,
      unreadNotifications,
    },
  });
}
