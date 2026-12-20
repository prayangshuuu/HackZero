import { NextResponse } from "next/server";
import { apiError } from "../../../../../lib/api";
import { requireApiUser } from "../../../../../lib/api-auth";
import { getAuditLog } from "../../../../../lib/audit-logs";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiUser(request, "admin");
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  const log = await getAuditLog(id);
  if (!log) {
    return apiError(404, "not_found", "Audit log entry not found.");
  }
  return NextResponse.json({ log });
}
