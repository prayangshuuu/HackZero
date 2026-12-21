from django.apps import apps
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from hackzero.api import ApiError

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


class SupportTicketsApi(APIView):
    def get(self, request):
        qs = (
            SupportTicket.objects.all()
            if request.user.is_staff
            else SupportTicket.objects.filter(requester=request.user)
        )
        status_filter = request.query_params.get("status")
        if status_filter:
            if status_filter not in SupportTicket.Status.values:
                raise ApiError(400, "invalid_request", "Invalid status filter.")
            qs = qs.filter(status=status_filter)
        return Response({"tickets": [t.to_payload() for t in qs[:50]]})

    def post(self, request):
        data = request.data
        if not isinstance(data, dict):
            raise ApiError(400, "invalid_request", "A JSON object body is required.")
        subject = str(data.get("subject", "")).strip()
        description = str(data.get("description", "")).strip()
        priority = data.get("priority", SupportTicket.Priority.MEDIUM)
        if not subject or len(subject) > 160:
            raise ApiError(
                400, "invalid_request", "subject must be 1 to 160 characters."
            )
        if not description or len(description) > 4000:
            raise ApiError(
                400, "invalid_request", "description must be 1 to 4000 characters."
            )
        if priority not in SupportTicket.Priority.values:
            raise ApiError(400, "invalid_request", "Invalid priority.")
        ticket = SupportTicket.objects.create(
            subject=subject,
            description=description,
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
        return Response({"ticket": ticket.to_payload()}, status=status.HTTP_201_CREATED)


class SupportTicketDetailApi(APIView):
    def get(self, request, pk):
        ticket = SupportTicket.objects.filter(pk=pk).first()
        if ticket is None:
            raise ApiError(404, "not_found", "Support ticket not found.")
        if not request.user.is_staff and ticket.requester_id != request.user.pk:
            raise ApiError(403, "forbidden", "You do not own this ticket.")
        return Response({"ticket": ticket.to_payload()})

    def patch(self, request, pk):
        ticket = SupportTicket.objects.filter(pk=pk).first()
        if ticket is None:
            raise ApiError(404, "not_found", "Support ticket not found.")
        is_admin = request.user.is_staff
        if not is_admin and ticket.requester_id != request.user.pk:
            raise ApiError(403, "forbidden", "You do not own this ticket.")
        data = request.data
        if not isinstance(data, dict):
            raise ApiError(400, "invalid_request", "A JSON object body is required.")
        if not is_admin and any(
            k in data
            for k in (
                "status",
                "priority",
                "assignedToId",
                "assignedToName",
                "staffNotes",
            )
        ):
            raise ApiError(
                403,
                "forbidden",
                "Only staff can change ticket queue status or ownership.",
            )
        changes = {}
        if "subject" in data:
            val = data["subject"]
            if not isinstance(val, str) or not val.strip() or len(val) > 160:
                raise ApiError(400, "invalid_request", "subject is invalid.")
            ticket.subject = val.strip()
            changes["subject"] = ticket.subject
        if "description" in data:
            val = data["description"]
            if not isinstance(val, str) or not val.strip() or len(val) > 4000:
                raise ApiError(400, "invalid_request", "description is invalid.")
            ticket.description = val.strip()
            changes["description"] = True
        if "status" in data:
            val = data["status"]
            if val not in SupportTicket.Status.values:
                raise ApiError(400, "invalid_request", "status is invalid.")
            ticket.status = val
            changes["status"] = val
        if "priority" in data:
            val = data["priority"]
            if val not in SupportTicket.Priority.values:
                raise ApiError(400, "invalid_request", "priority is invalid.")
            ticket.priority = val
            changes["priority"] = val
        if "assignedToId" in data:
            val = data["assignedToId"]
            if val is not None and not isinstance(val, str):
                raise ApiError(400, "invalid_request", "assignedToId is invalid.")
            ticket.assigned_to_id = val
            changes["assignedToId"] = val
        if "assignedToName" in data:
            val = data["assignedToName"]
            if val is not None and not isinstance(val, str):
                raise ApiError(400, "invalid_request", "assignedToName is invalid.")
            ticket.assigned_to_name = val
            changes["assignedToName"] = val
        if "staffNotes" in data:
            val = data["staffNotes"]
            if not isinstance(val, str) or len(val) > 2000:
                raise ApiError(400, "invalid_request", "staffNotes is invalid.")
            ticket.staff_notes = val
            changes["staffNotes"] = True
        ticket.save()
        _try_audit(
            request.user,
            "ticket.updated",
            ticket.pk,
            f"Updated support ticket: {ticket.subject}",
            changes,
        )
        return Response({"ticket": ticket.to_payload()})

    def delete(self, request, pk):
        ticket = SupportTicket.objects.filter(pk=pk).first()
        if ticket is None:
            raise ApiError(404, "not_found", "Support ticket not found.")
        staff = request.user.is_staff and request.user.has_usable_password()
        if not staff and ticket.requester_id != request.user.pk:
            raise ApiError(403, "forbidden", "You do not own this ticket.")
        ticket.delete()
        _try_audit(request.user, "ticket.deleted", pk, "Deleted support ticket", {})
        return Response(status=status.HTTP_204_NO_CONTENT)
