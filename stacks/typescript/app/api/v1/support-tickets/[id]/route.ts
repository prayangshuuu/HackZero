import { NextResponse } from "next/server";
import { apiError, parseJsonBody } from "../../../../../lib/api";
import { requireApiUser } from "../../../../../lib/api-auth";
import {
  deleteSupportTicket,
  getSupportTicket,
  updateSupportTicket,
  type TicketPriority,
  type TicketStatus,
} from "../../../../../lib/support-tickets";

const STATUSES = new Set<TicketStatus>([
  "open",
  "in_progress",
  "resolved",
  "closed",
]);
const PRIORITIES = new Set<TicketPriority>(["low", "medium", "high", "urgent"]);

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiUser(request);
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  const ticket = await getSupportTicket(id);
  if (!ticket) {
    return apiError(404, "not_found", "Support ticket not found.");
  }
  if (auth.user.role !== "admin" && ticket.requesterId !== auth.user.id) {
    return apiError(403, "forbidden", "You do not own this ticket.");
  }
  return NextResponse.json({ ticket });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiUser(request);
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  const ticket = await getSupportTicket(id);
  if (!ticket) {
    return apiError(404, "not_found", "Support ticket not found.");
  }
  const isAdmin = auth.user.role === "admin";
  if (!isAdmin && ticket.requesterId !== auth.user.id) {
    return apiError(403, "forbidden", "You do not own this ticket.");
  }

  const body = await parseJsonBody<Record<string, unknown>>(request);
  if (!body) {
    return apiError(400, "invalid_request", "A JSON object body is required.");
  }

  if (
    !isAdmin &&
    (body.status !== undefined ||
      body.assignedToId !== undefined ||
      body.assignedToName !== undefined ||
      body.staffNotes !== undefined ||
      body.priority !== undefined)
  ) {
    return apiError(
      403,
      "forbidden",
      "Only staff can change ticket queue status or ownership.",
    );
  }

  const patch: Parameters<typeof updateSupportTicket>[1] = {};
  if (body.subject !== undefined) {
    if (
      typeof body.subject !== "string" ||
      body.subject.trim().length === 0 ||
      body.subject.length > 160
    ) {
      return apiError(400, "invalid_request", "subject is invalid.");
    }
    patch.subject = body.subject.trim();
  }
  if (body.description !== undefined) {
    if (
      typeof body.description !== "string" ||
      body.description.trim().length === 0 ||
      body.description.length > 4000
    ) {
      return apiError(400, "invalid_request", "description is invalid.");
    }
    patch.description = body.description.trim();
  }
  if (body.status !== undefined) {
    if (
      typeof body.status !== "string" ||
      !STATUSES.has(body.status as TicketStatus)
    ) {
      return apiError(400, "invalid_request", "status is invalid.");
    }
    patch.status = body.status as TicketStatus;
  }
  if (body.priority !== undefined) {
    if (
      typeof body.priority !== "string" ||
      !PRIORITIES.has(body.priority as TicketPriority)
    ) {
      return apiError(400, "invalid_request", "priority is invalid.");
    }
    patch.priority = body.priority as TicketPriority;
  }
  if (body.assignedToId !== undefined) {
    if (body.assignedToId !== null && typeof body.assignedToId !== "string") {
      return apiError(400, "invalid_request", "assignedToId is invalid.");
    }
    patch.assignedToId = body.assignedToId;
  }
  if (body.assignedToName !== undefined) {
    if (
      body.assignedToName !== null &&
      typeof body.assignedToName !== "string"
    ) {
      return apiError(400, "invalid_request", "assignedToName is invalid.");
    }
    patch.assignedToName = body.assignedToName;
  }
  if (body.staffNotes !== undefined) {
    if (typeof body.staffNotes !== "string" || body.staffNotes.length > 2000) {
      return apiError(400, "invalid_request", "staffNotes is invalid.");
    }
    patch.staffNotes = body.staffNotes;
  }

  const updated = await updateSupportTicket(ticket, patch, auth.user);
  return NextResponse.json({ ticket: updated });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiUser(request);
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  const ticket = await getSupportTicket(id);
  if (!ticket) return apiError(404, "not_found", "Support ticket not found.");
  if (auth.user.role !== "admin" && ticket.requesterId !== auth.user.id) {
    return apiError(403, "forbidden", "You do not own this ticket.");
  }
  if (!(await deleteSupportTicket(ticket, auth.user))) {
    return apiError(404, "not_found", "Support ticket not found.");
  }
  return new NextResponse(null, { status: 204 });
}
