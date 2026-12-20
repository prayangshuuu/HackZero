from django.urls import path

from . import api

urlpatterns = [
    path("audit-logs", api.AuditLogsApi.as_view(), name="api-audit-logs"),
    path(
        "audit-logs/<int:pk>",
        api.AuditLogDetailApi.as_view(),
        name="api-audit-log-detail",
    ),
]
