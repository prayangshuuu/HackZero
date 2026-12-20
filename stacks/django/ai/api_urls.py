from django.urls import path

from . import api

urlpatterns = [
    path("ai/config", api.AiConfigView.as_view(), name="api-ai-config"),
    path("ai/documents", api.AiDocumentsView.as_view(), name="api-ai-documents"),
    path(
        "ai/documents/<uuid:doc_id>",
        api.AiDocumentDetailView.as_view(),
        name="api-ai-document-detail",
    ),
    path("ai/query", api.AiQueryView.as_view(), name="api-ai-query"),
]
