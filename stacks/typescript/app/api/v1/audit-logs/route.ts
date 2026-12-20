import { NextResponse } from "next/server";
import { requireApiUser } from "../../../../lib/api-auth";
import { listAuditLogs } from "../../../../lib/audit-logs";

export async function GET(request: Request) {
  const auth = await requireApiUser(request, "admin");
  if (!auth.ok) return auth.response;

  const url = new URL(request.url);
  const action = url.searchParams.get("action") ?? undefined;
  const resourceType = url.searchParams.get("resourceType") ?? undefined;
  const rawLimit = Number(url.searchParams.get("limit") ?? "50");
  const limit = Number.isFinite(rawLimit) ? rawLimit : 50;

  const logs = await listAuditLogs({ action, resourceType, limit });
  return NextResponse.json({ logs });
}
