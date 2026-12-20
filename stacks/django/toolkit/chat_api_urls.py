from django.urls import path

from . import chat_api

urlpatterns = [
    path("chat/messages", chat_api.ChatMessagesView.as_view(), name="api-chat"),
]
