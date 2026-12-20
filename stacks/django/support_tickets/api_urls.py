from django.urls import path

from . import api

urlpatterns = [
    path(
        "support-tickets", api.SupportTicketsApi.as_view(), name="api-support-tickets"
    ),
    path(
        "support-tickets/<int:pk>",
        api.SupportTicketDetailApi.as_view(),
        name="api-support-ticket-detail",
    ),
]
