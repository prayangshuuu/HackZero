from django.apps import apps
from django.contrib.auth.decorators import login_required
from django.db import transaction
from django.http import HttpResponseForbidden
from django.shortcuts import redirect, render
from django.views.decorators.http import require_http_methods, require_POST

from .forms import SystemSettingsForm
from .models import SystemSettings


def can_manage(user):
    return user.is_staff and user.has_usable_password()


def record_change(user, action, changes):
    if not apps.is_installed("audit_logs"):
        return
    model = apps.get_model("audit_logs", "AuditLog")
    model.objects.create(
        actor_id=str(user.pk),
        actor_name=user.get_full_name() or user.get_username(),
        actor_role="admin",
        action=f"settings.{action}",
        resource_type="system_settings",
        resource_id="1",
        summary=f"System settings {action}",
        changes=changes,
    )


@login_required
@require_http_methods(["GET", "HEAD", "POST"])
def index(request):
    settings_obj = SystemSettings.get_solo()
    manage = can_manage(request.user)
    form = SystemSettingsForm(instance=settings_obj) if manage else None
    if request.method == "POST":
        if not manage:
            return HttpResponseForbidden("Staff access required.")
        with transaction.atomic():
            locked, _ = SystemSettings.objects.select_for_update().get_or_create(pk=1)
            form = SystemSettingsForm(request.POST, instance=locked)
            if form.is_valid():
                form.save()
                record_change(request.user, "updated", {"fields": form.changed_data})
                return redirect("system_settings:index")
    return render(
        request,
        "system_settings/index.html",
        {"settings_obj": settings_obj, "form": form},
    )


@login_required
@require_POST
def reset(request):
    if not can_manage(request.user):
        return HttpResponseForbidden("Staff access required.")
    with transaction.atomic():
        SystemSettings(pk=1).save()
        record_change(request.user, "reset", {})
    return redirect("system_settings:index")
