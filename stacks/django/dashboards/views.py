from django.apps import apps
from django.contrib.auth.decorators import login_required
from django.shortcuts import render


def _safe_count(app_label, model_name, **filters):
    if not apps.is_installed(app_label):
        return 0
    model = apps.get_model(app_label, model_name)
    return model.objects.filter(**filters).count()


@login_required
def index(request):
    user = request.user
    context = {
        "my_projects": _safe_count("workspace", "Project", owner=user),
        "my_tasks": _safe_count("toolkit", "Task", owner=user),
        "my_open_tickets": _safe_count(
            "support_tickets",
            "SupportTicket",
            requester=user,
            status__in=["open", "in_progress"],
        ),
        "all_open_tickets": _safe_count(
            "support_tickets",
            "SupportTicket",
            status__in=["open", "in_progress"],
        )
        if user.is_staff
        else 0,
        "audit_events": _safe_count("audit_logs", "AuditLog") if user.is_staff else 0,
    }
    return render(request, "dashboards/index.html", context)
