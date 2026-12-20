from django.urls import path

from . import api

urlpatterns = [
    path("dashboards/user", api.UserDashboardApi.as_view(), name="api-user-dashboard"),
    path(
        "dashboards/admin", api.AdminDashboardApi.as_view(), name="api-admin-dashboard"
    ),
]
