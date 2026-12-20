import re

from django.apps import apps
from django.contrib.auth.decorators import login_required
from django.http import HttpResponseForbidden
from django.shortcuts import redirect, render

from .models import SystemSettings

HEX_COLOR = re.compile(r"^#[0-9a-fA-F]{6}$")


def _try_audit(user, changes):
    if not apps.is_installed("audit_logs"):
        return
    model = apps.get_model("audit_logs", "AuditLog")
    model.objects.create(
        actor_id=str(user.pk),
        actor_name=user.get_full_name() or user.get_username(),
        actor_role="admin" if user.is_staff else "user",
        action="settings.updated",
        resource_type="system_settings",
        resource_id="1",
        summary="Updated platform system settings",
        changes=changes,
    )


@login_required
def index(request):
    settings_obj = SystemSettings.get_solo()
    if request.method == "POST":
        if not request.user.is_staff:
            return HttpResponseForbidden("Staff access required.")
        app_name = request.POST.get("app_name", "").strip()
        tagline = request.POST.get("tagline", "").strip()
        primary_color = request.POST.get("primary_color", "#0f172a").strip()
        support_email = request.POST.get("support_email", "").strip()
        if app_name and HEX_COLOR.match(primary_color):
            settings_obj.app_name = app_name[:80]
            settings_obj.tagline = tagline[:160]
            settings_obj.primary_color = primary_color
            if support_email:
                settings_obj.support_email = support_email[:254]
            settings_obj.maintenance_mode = request.POST.get("maintenance_mode") == "on"
            settings_obj.allow_demo_access = (
                request.POST.get("allow_demo_access") == "on"
            )
            settings_obj.webhooks_enabled = request.POST.get("webhooks_enabled") == "on"
            settings_obj.save()
            _try_audit(request.user, {"appName": settings_obj.app_name})
        return redirect("system_settings:index")
    return render(
        request,
        "system_settings/index.html",
        {"settings_obj": settings_obj},
    )
