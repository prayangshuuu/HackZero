from django.urls import path

from . import views

app_name = "email_sign_in"

urlpatterns = [
    path("", views.request_code, name="request"),
    path("verify/", views.verify_code, name="verify"),
]
