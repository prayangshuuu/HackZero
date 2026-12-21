from django.http import JsonResponse
from django.shortcuts import render
from rest_framework.exceptions import AuthenticationFailed

from hackzero.api import error_body
from system_settings.models import SystemSettings
from system_settings.views import can_manage
from tokens.authentication import BearerTokenAuthentication


class MaintenanceMiddleware:
    exempt_views = {"health", "api-health", "signin", "signout", "api-token"}

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        return self.get_response(request)

    def process_view(self, request, _view, _args, _kwargs):
        if request.resolver_match.view_name in self.exempt_views:
            return None
        if not SystemSettings.objects.filter(pk=1, maintenance_mode=True).exists():
            return None

        if request.path_info.startswith("/api/v1/"):
            try:
                credentials = BearerTokenAuthentication().authenticate(request)
            except AuthenticationFailed:
                credentials = None
            if credentials and can_manage(credentials[0]):
                return None
            response = JsonResponse(
                error_body("maintenance", "HackZero is undergoing maintenance."),
                status=503,
            )
        else:
            if can_manage(request.user):
                return None
            response = render(request, "maintenance/index.html", status=503)

        response["Cache-Control"] = "no-store"
        return response
