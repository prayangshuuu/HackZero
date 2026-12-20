import { NextResponse } from "next/server";
import { apiError, parseJsonBody } from "../../../../lib/api";
import { requireApiUser } from "../../../../lib/api-auth";
import {
  createSupportTicket,
  listSupportTickets,
  type TicketPriority,
  type TicketStatus,
} from "../../../../lib/support-tickets";

const STATUSES = new Set<TicketStatus>([
  "open",
  "in_progress",
  "resolved",
  "closed",
]);
const PRIORITIES = new Set<TicketPriority>(["low", "medium", "high", "urgent"]);

export async function GET(request: Request) {
  const auth = await requireApiUser(request);
  if (!auth.ok) return auth.response;

  const url = new URL(request.url);
  const statusParam = url.searchParams.get("status");
  if (statusParam && !STATUSES.has(statusParam as TicketStatus)) {
    return apiError(400, "invalid_request", "Invalid status filter.");
  }

  const tickets = await listSupportTickets({
    actorId: auth.user.id,
    isAdmin: auth.user.role === "admin",
    status: (statusParam as TicketStatus | null) ?? undefined,
  });
  return NextResponse.json({ tickets });
}

export async function POST(request: Request) {
  const auth = await requireApiUser(request);
  if (!auth.ok) return auth.response;

  const body = await parseJsonBody<Record<string, unknown>>(request);
  if (!body) {
    return apiError(400, "invalid_request", "A JSON object body is required.");
  }
  const subject = typeof body.subject === "string" ? body.subject.trim() : "";
  const description =
    typeof body.description === "string" ? body.description.trim() : "";
  const priority = typeof body.priority === "string" ? body.priority : "medium";

  if (!subject || subject.length > 160) {
    return apiError(
      400,
      "invalid_request",
      "subject must be 1 to 160 characters.",
    );
  }
  if (!description || description.length > 4000) {
    return apiError(
      400,
      "invalid_request",
      "description must be 1 to 4000 characters.",
    );
  }
  if (!PRIORITIES.has(priority as TicketPriority)) {
    return apiError(400, "invalid_request", "Invalid priority.");
  }

  const ticket = await createSupportTicket({
    subject,
    description,
    priority: priority as TicketPriority,
    actor: auth.user,
  });
  return NextResponse.json({ ticket }, { status: 201 });
}
