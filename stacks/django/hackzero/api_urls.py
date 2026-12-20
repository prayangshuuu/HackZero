from django.urls import include, path

from . import api

KIT_URLS = [
    # Installed kits add their API URL modules here.
    "tokens.urls",
    "dashboards.api_urls",
    "system_settings.api_urls",
    "audit_logs.api_urls",
    "support_tickets.api_urls",
    "workspace.api_urls",
    "toolkit.api_urls",
    "ai.api_urls",
    "billing.api_urls",
]

urlpatterns = [
    path("health", api.Health.as_view(), name="api-health"),
    *(path("", include(module)) for module in KIT_URLS),
]
