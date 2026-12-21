from django.urls import path

from . import views

app_name = "passkeys"

urlpatterns = [
    path("dashboard/passkeys/", views.index, name="index"),
    path(
        "dashboard/passkeys/options/", views.register_options, name="register_options"
    ),
    path(
        "dashboard/passkeys/register/",
        views.register_complete,
        name="register_complete",
    ),
    path("dashboard/passkeys/<int:pk>/rename/", views.rename_passkey, name="rename"),
    path("dashboard/passkeys/<int:pk>/delete/", views.delete_passkey, name="delete"),
    path("sign-in/passkeys/options/", views.signin_options, name="signin_options"),
    path("sign-in/passkeys/", views.signin_complete, name="signin_complete"),
]
