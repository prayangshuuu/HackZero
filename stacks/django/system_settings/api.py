import re

from django.apps import apps
from rest_framework.response import Response
from rest_framework.views import APIView

from hackzero.api import ApiError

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


class SystemSettingsApi(APIView):
    def get(self, request):
        return Response({"settings": SystemSettings.get_solo().to_payload()})

    def patch(self, request):
        if not request.user.is_staff:
            raise ApiError(403, "forbidden", "Admin access is required.")
        data = request.data
        if not isinstance(data, dict):
            raise ApiError(400, "invalid_request", "A JSON object body is required.")
        obj = SystemSettings.get_solo()
        changes = {}
        if "appName" in data:
            val = data["appName"]
            if not isinstance(val, str) or not val.strip() or len(val) > 80:
                raise ApiError(400, "invalid_request", "appName is invalid.")
            obj.app_name = val.strip()
            changes["appName"] = obj.app_name
        if "tagline" in data:
            val = data["tagline"]
            if not isinstance(val, str) or len(val) > 160:
                raise ApiError(400, "invalid_request", "tagline is invalid.")
            obj.tagline = val.strip()
            changes["tagline"] = obj.tagline
        if "primaryColor" in data:
            val = data["primaryColor"]
            if not isinstance(val, str) or not HEX_COLOR.match(val):
                raise ApiError(400, "invalid_request", "primaryColor must be #RRGGBB.")
            obj.primary_color = val
            changes["primaryColor"] = val
        if "supportEmail" in data:
            val = data["supportEmail"]
            if not isinstance(val, str) or len(val) > 254:
                raise ApiError(400, "invalid_request", "supportEmail is invalid.")
            obj.support_email = val.strip()
            changes["supportEmail"] = obj.support_email
        if "maintenanceMode" in data:
            if not isinstance(data["maintenanceMode"], bool):
                raise ApiError(400, "invalid_request", "maintenanceMode must be bool.")
            obj.maintenance_mode = data["maintenanceMode"]
            changes["maintenanceMode"] = obj.maintenance_mode
        if "allowDemoAccess" in data:
            if not isinstance(data["allowDemoAccess"], bool):
                raise ApiError(400, "invalid_request", "allowDemoAccess must be bool.")
            obj.allow_demo_access = data["allowDemoAccess"]
            changes["allowDemoAccess"] = obj.allow_demo_access
        if "integrations" in data:
            integ = data["integrations"]
            if not isinstance(integ, dict):
                raise ApiError(
                    400, "invalid_request", "integrations must be an object."
                )
            if "webhooksEnabled" in integ:
                if not isinstance(integ["webhooksEnabled"], bool):
                    raise ApiError(
                        400, "invalid_request", "webhooksEnabled must be bool."
                    )
                obj.webhooks_enabled = integ["webhooksEnabled"]
            if "webhookUrl" in integ:
                if (
                    not isinstance(integ["webhookUrl"], str)
                    or len(integ["webhookUrl"]) > 300
                ):
                    raise ApiError(400, "invalid_request", "webhookUrl is invalid.")
                obj.webhook_url = integ["webhookUrl"].strip()
            if "emailNotifications" in integ:
                if not isinstance(integ["emailNotifications"], bool):
                    raise ApiError(
                        400, "invalid_request", "emailNotifications must be bool."
                    )
                obj.email_notifications = integ["emailNotifications"]
            if "aiAssistantEnabled" in integ:
                if not isinstance(integ["aiAssistantEnabled"], bool):
                    raise ApiError(
                        400, "invalid_request", "aiAssistantEnabled must be bool."
                    )
                obj.ai_assistant_enabled = integ["aiAssistantEnabled"]
            changes["integrations"] = integ
        obj.save()
        _try_audit(request.user, changes)
        return Response({"settings": obj.to_payload()})
