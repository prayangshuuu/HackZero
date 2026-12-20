import { NextResponse } from "next/server";
import { requireApiUser } from "../../../../lib/api-auth";
import { getUpdates } from "../../../../lib/updates/data";
import { getWorkspace } from "../../../../lib/workspace/data";

export async function GET(request: Request) {
  const auth = await requireApiUser(request);
  if (!auth.ok) return auth.response;
  const [ws, upd] = await Promise.all([
    getWorkspace(auth.user.id),
    getUpdates(auth.user.id),
  ]);
  return NextResponse.json({
    projects: ws.projects.length,
    files: upd.files.length,
    notifications: upd.updates.length,
    unreadNotifications: upd.updates.filter((u) => !u.seen).length,
  });
}
