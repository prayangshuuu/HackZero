from django.urls import path

from . import api

urlpatterns = [
    path("toolkit/tasks", api.TasksView.as_view(), name="api-tasks"),
    path(
        "toolkit/tasks/<int:pk>",
        api.TaskDetailView.as_view(),
        name="api-task-detail",
    ),
    path(
        "toolkit/text/inspect",
        api.TextInspectView.as_view(),
        name="api-text-inspect",
    ),
]
