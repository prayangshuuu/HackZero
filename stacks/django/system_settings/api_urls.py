from django.urls import path

from . import api

urlpatterns = [
    path("settings", api.SystemSettingsApi.as_view(), name="api-system-settings"),
]
