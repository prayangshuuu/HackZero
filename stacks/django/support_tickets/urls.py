from django.urls import path

from . import views

app_name = "support_tickets"

urlpatterns = [
    path("", views.index, name="index"),
]
