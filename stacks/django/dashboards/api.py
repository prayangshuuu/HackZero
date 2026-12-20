from django.apps import apps
from django.contrib.auth import get_user_model
from rest_framework.response import Response
from rest_framework.views import APIView

from hackzero.api import ApiError
from tokens.views import user_payload


def _safe_count(app_label, model_name, **filters):
    if not apps.is_installed(app_label):
        return 0
    model = apps.get_model(app_label, model_name)
    return model.objects.filter(**filters).count()


def _safe_maintenance_mode():
    if not apps.is_installed("system_settings"):
        return False
    model = apps.get_model("system_settings", "SystemSettings")
    row = model.objects.filter(pk=1).first()
    return bool(row.maintenance_mode) if row else False


class UserDashboardApi(APIView):
    def get(self, request):
        user = request.user
        role = "admin" if user.is_staff else "user"
        return Response(
            {
                "role": role,
                "user": user_payload(user),
                "summary": {
                    "projects": _safe_count("workspace", "Project", owner=user),
                    "tasks": _safe_count("toolkit", "Task", owner=user),
                    "openTickets": _safe_count(
                        "support_tickets",
                        "SupportTicket",
                        requester=user,
                        status__in=["open", "in_progress"],
                    ),
                    "unreadNotifications": _safe_count(
                        "workspace", "Notification", owner=user, read=False
                    ),
                },
            }
        )


class AdminDashboardApi(APIView):
    def get(self, request):
        if not request.user.is_staff:
            raise ApiError(403, "forbidden", "Admin access is required.")
        open_count = _safe_count("support_tickets", "SupportTicket", status="open")
        in_progress_count = _safe_count(
            "support_tickets", "SupportTicket", status="in_progress"
        )
        resolved_count = _safe_count(
            "support_tickets", "SupportTicket", status="resolved"
        )
        closed_count = _safe_count("support_tickets", "SupportTicket", status="closed")
        return Response(
            {
                "role": "admin",
                "user": user_payload(request.user),
                "summary": {
                    "totalUsers": get_user_model().objects.count(),
                    "openTickets": open_count + in_progress_count,
                    "auditEvents": _safe_count("audit_logs", "AuditLog"),
                    "maintenanceMode": _safe_maintenance_mode(),
                },
                "queues": {
                    "open": open_count,
                    "inProgress": in_progress_count,
                    "resolved": resolved_count,
                    "closed": closed_count,
                },
            }
        )
