import { NextResponse } from "next/server";
import {
  hasFormBody,
  isSameOrigin,
  redirectTo,
} from "../../../../lib/form-request";
import { getSession } from "../../../../lib/session";
import {
  createSupportTicket,
  deleteSupportTicket,
  getSupportTicket,
  updateSupportTicket,
  type TicketPriority,
  type TicketStatus,
} from "../../../../lib/support-tickets";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return new NextResponse("Forbidden", { status: 403 });
  }
  const session = await getSession();
  if (!session) return redirectTo("/sign-in");
  if (!hasFormBody(request, "application/x-www-form-urlencoded", 16 * 1024)) {
    return new NextResponse("Invalid form submission", { status: 400 });
  }
  const form = await request.formData();
  const intent = String(form.get("intent") ?? "");
  const actor = {
    id: session.id,
    name:
      session.name ??
      (session.role === "operator" ? "Operator" : "Demo Member"),
    role: (session.role === "operator" ? "admin" : "user") as "admin" | "user",
  };

  if (intent === "create") {
    const subject = String(form.get("subject") ?? "").trim();
    const description = String(form.get("description") ?? "").trim();
    const priority = String(form.get("priority") ?? "medium") as TicketPriority;
    if (!subject || !description) {
      return new NextResponse("Subject and description are required", {
        status: 400,
      });
    }
    await createSupportTicket({ subject, description, priority, actor });
    return redirectTo("/dashboard/support");
  }

  if (intent === "edit" || intent === "delete") {
    const ticket = await getSupportTicket(String(form.get("id") ?? ""));
    if (!ticket) return new NextResponse("Not found", { status: 404 });
    if (actor.role !== "admin" && ticket.requesterId !== actor.id) {
      return new NextResponse("Forbidden", { status: 403 });
    }
    if (intent === "delete") {
      await deleteSupportTicket(ticket, actor);
    } else {
      const subject = String(form.get("subject") ?? "").trim();
      const description = String(form.get("description") ?? "").trim();
      if (
        !subject ||
        subject.length > 160 ||
        !description ||
        description.length > 4000
      ) {
        return new NextResponse("Invalid ticket details", { status: 400 });
      }
      await updateSupportTicket(ticket, { subject, description }, actor);
    }
    return redirectTo("/dashboard/support");
  }

  if (intent === "update") {
    if (session.role !== "operator") {
      return new NextResponse("Forbidden", { status: 403 });
    }
    const id = String(form.get("id") ?? "");
    const ticket = await getSupportTicket(id);
    if (!ticket) {
      return new NextResponse("Not found", { status: 404 });
    }
    const status = String(form.get("status") ?? ticket.status) as TicketStatus;
    const staffName = String(form.get("assignedToName") ?? "").trim();
    await updateSupportTicket(
      ticket,
      {
        status,
        assignedToId: staffName ? "operator" : null,
        assignedToName: staffName || null,
      },
      actor,
    );
    return redirectTo("/dashboard/support");
  }

  return new NextResponse("Unsupported intent", { status: 400 });
}
