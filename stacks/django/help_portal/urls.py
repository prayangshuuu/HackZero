from django.urls import path

from . import views

app_name = "help_portal"
urlpatterns = [
    path("", views.browse, name="browse"),
    path("articles/<slug:slug>/", views.read, name="article"),
    path("manage/", views.manage, name="manage"),
    path("manage/new/", views.edit, name="new"),
    path("manage/<int:pk>/", views.edit, name="edit"),
    path("manage/<int:pk>/delete/", views.delete, name="delete"),
]
