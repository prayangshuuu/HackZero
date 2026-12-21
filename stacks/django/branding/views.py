from django.contrib.auth.decorators import login_required
from django.db import transaction
from django.http import HttpResponseForbidden
from django.shortcuts import redirect, render
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_http_methods

from system_settings.forms import SystemSettingsForm
from system_settings.models import SystemSettings
from system_settings.views import can_manage, record_change


class BrandingForm(SystemSettingsForm):
    class Meta(SystemSettingsForm.Meta):
        fields = ("app_name", "tagline", "primary_color", "support_email")


@login_required
@never_cache
@require_http_methods(["GET", "HEAD", "POST"])
def index(request):
    if not can_manage(request.user):
        return HttpResponseForbidden("Staff access required.")
    if request.method == "POST":
        with transaction.atomic():
            settings_obj, _ = SystemSettings.objects.select_for_update().get_or_create(
                pk=1
            )
            form = BrandingForm(request.POST, instance=settings_obj)
            if request.POST.get("intent") == "reset":
                defaults = SystemSettings()
                for field in BrandingForm.Meta.fields:
                    setattr(settings_obj, field, getattr(defaults, field))
                settings_obj.save(
                    update_fields=(*BrandingForm.Meta.fields, "updated_at")
                )
                record_change(request.user, "branding_reset", {})
                return redirect("branding:index")
            if form.is_valid():
                form.save()
                record_change(
                    request.user, "branding_updated", {"fields": form.changed_data}
                )
                return redirect("branding:index")
    else:
        form = BrandingForm(instance=SystemSettings.get_solo())
    return render(request, "branding/index.html", {"form": form})
