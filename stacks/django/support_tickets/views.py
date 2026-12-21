from django.apps import apps
from django.contrib.auth.decorators import login_required
from django.http import HttpResponseForbidden
from django.shortcuts import get_object_or_404, redirect, render

from .models import SupportTicket


def _try_audit(user, action, ticket_id, summary, changes):
    if not apps.is_installed("audit_logs"):
        return
    model = apps.get_model("audit_logs", "AuditLog")
    model.objects.create(
        actor_id=str(user.pk),
        actor_name=user.get_full_name() or user.get_username(),
        actor_role="admin" if user.is_staff else "user",
        action=action,
        resource_type="support_ticket",
        resource_id=str(ticket_id),
        summary=summary,
        changes=changes,
    )


@login_required
def index(request):
    if request.method == "POST":
        intent = request.POST.get("intent", "create")
        if intent == "create":
            subject = request.POST.get("subject", "").strip()
            description = request.POST.get("description", "").strip()
            priority = request.POST.get("priority", SupportTicket.Priority.MEDIUM)
            if subject and description and priority in SupportTicket.Priority.values:
                ticket = SupportTicket.objects.create(
                    subject=subject[:160],
                    description=description[:4000],
                    priority=priority,
                    requester=request.user,
                )
                _try_audit(
                    request.user,
                    "ticket.created",
                    ticket.pk,
                    f"Created support ticket: {ticket.subject}",
                    {"priority": priority},
                )
            return redirect("support_tickets:index")
        if intent in {"edit", "delete"}:
            ticket_id = request.POST.get("ticket_id", "")
            if (
                not ticket_id.isascii()
                or not ticket_id.isdecimal()
                or len(ticket_id) > 18
            ):
                return redirect("support_tickets:index")
            staff = request.user.is_staff and request.user.has_usable_password()
            tickets = (
                SupportTicket.objects.all()
                if staff
                else SupportTicket.objects.filter(requester=request.user)
            )
            ticket = get_object_or_404(tickets, pk=ticket_id)
            if intent == "delete":
                pk = ticket.pk
                ticket.delete()
                _try_audit(
                    request.user, "ticket.deleted", pk, "Deleted support ticket", {}
                )
            else:
                subject = request.POST.get("subject", "").strip()
                description = request.POST.get("description", "").strip()
                if (
                    subject
                    and description
                    and len(subject) <= 160
                    and len(description) <= 4000
                ):
                    ticket.subject, ticket.description = subject, description
                    ticket.save(update_fields=["subject", "description", "updated_at"])
            return redirect("support_tickets:index")
        if intent == "update":
            if not request.user.is_staff:
                return HttpResponseForbidden("Staff access required.")
            ticket = SupportTicket.objects.filter(
                pk=request.POST.get("ticket_id")
            ).first()
            if ticket:
                status_val = request.POST.get("status", ticket.status)
                if status_val in SupportTicket.Status.values:
                    ticket.status = status_val
                staff_name = request.POST.get("assigned_to_name", "").strip()
                ticket.assigned_to_name = staff_name[:150] or None
                ticket.assigned_to_id = str(request.user.pk) if staff_name else None
                ticket.save()
                _try_audit(
                    request.user,
                    "ticket.updated",
                    ticket.pk,
                    f"Updated support ticket: {ticket.subject}",
                    {
                        "status": ticket.status,
                        "assignedToName": ticket.assigned_to_name,
                    },
                )
            return redirect("support_tickets:index")
    tickets = (
        SupportTicket.objects.all()
        if request.user.is_staff
        else SupportTicket.objects.filter(requester=request.user)
    )
    return render(
        request,
        "support_tickets/index.html",
        {"tickets": tickets[:50]},
    )
