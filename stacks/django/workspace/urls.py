from django.urls import path

from . import views

app_name = "workspace"
urlpatterns = [
    path("", views.index, name="index"),
    path("projects/new/", views.create_project, name="create-project"),
    path("projects/<int:pk>/", views.edit_project, name="edit-project"),
    path("projects/<int:pk>/delete/", views.delete_project, name="delete-project"),
    path("files/upload/", views.upload, name="upload"),
    path("files/<int:pk>/", views.download, name="download"),
    path("files/<int:pk>/delete/", views.delete_file, name="delete-file"),
    path("email/", views.email, name="email"),
    path("notifications/read/", views.mark_read, name="mark-read"),
]
