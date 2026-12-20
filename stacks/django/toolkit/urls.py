from django.urls import path

from . import chat, views

app_name = "toolkit"
urlpatterns = [
    path("", views.index, name="index"),
    path("tasks/", views.tasks, name="tasks"),
    path("tasks/<int:pk>/", views.task_action, name="task-action"),
    path("text/", views.text_tools, name="text"),
    path("chat/", chat.chat, name="chat"),
]
