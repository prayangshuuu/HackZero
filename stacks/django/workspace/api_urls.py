from django.urls import path

from . import api

urlpatterns = [
    path("workspace/projects", api.ProjectsView.as_view(), name="api-projects"),
    path(
        "workspace/projects/<int:pk>",
        api.ProjectDetailView.as_view(),
        name="api-project-detail",
    ),
    path(
        "workspace/notifications",
        api.NotificationsView.as_view(),
        name="api-notifications",
    ),
    path(
        "workspace/notifications/read",
        api.NotificationsReadView.as_view(),
        name="api-notifications-read",
    ),
]
