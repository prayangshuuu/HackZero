from django.urls import path

from . import views

app_name = "account_profile"
urlpatterns = [
    path("", views.information, name="information"),
    path("security/", views.security, name="security"),
    path("delete/", views.destroy, name="delete"),
]
