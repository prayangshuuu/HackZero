from django.urls import path

from . import views

app_name = "system_settings"

urlpatterns = [
    path("", views.index, name="index"),
    path("reset/", views.reset, name="reset"),
]
