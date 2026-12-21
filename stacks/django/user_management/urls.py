from django.urls import path

from . import views

app_name = "user_management"
urlpatterns = [
    path("", views.index, name="index"),
    path("create/", views.form, name="create"),
    path("<int:pk>/", views.show, name="show"),
    path("<int:pk>/edit/", views.form, name="edit"),
    path("<int:pk>/delete/", views.destroy, name="destroy"),
]
