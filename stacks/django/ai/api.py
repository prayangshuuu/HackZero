from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from hackzero.api import ApiError

from .models import AiDocument
from .rag import get_ai_config, query_ai_rag, serialize_document, update_ai_config


class AiConfigView(APIView):
    def get(self, request):
        return Response({"config": get_ai_config(request.user)})

    def put(self, request):
        if not isinstance(request.data, dict):
            raise ApiError(400, "invalid_request", "Expected a JSON object.")
        try:
            config = update_ai_config(request.user, request.data)
        except ValueError as exc:
            raise ApiError(400, "invalid_request", str(exc)) from exc
        return Response({"config": config})


class AiDocumentsView(APIView):
    def get(self, request):
        docs = AiDocument.objects.filter(owner=request.user)[:100]
        return Response({"documents": [serialize_document(doc) for doc in docs]})

    def post(self, request):
        title = request.data.get("title")
        content = request.data.get("content")
        source = request.data.get("source")
        if (
            not isinstance(title, str)
            or not title.strip()
            or len(title.strip()) > 160
            or not isinstance(content, str)
            or not content.strip()
            or len(content.strip()) > 12000
        ):
            raise ApiError(
                400,
                "invalid_request",
                "title (1-160 chars) and content (1-12000 chars) are required.",
            )
        clean_source = (
            source.strip()[:160]
            if isinstance(source, str) and source.strip()
            else "manual"
        )
        doc = AiDocument.objects.create(
            owner=request.user,
            title=title.strip()[:160],
            source=clean_source,
            content=content.strip()[:12000],
        )
        return Response(
            {"document": serialize_document(doc)}, status=status.HTTP_201_CREATED
        )


class AiDocumentDetailView(APIView):
    def delete(self, request, doc_id):
        deleted, _ = AiDocument.objects.filter(id=doc_id, owner=request.user).delete()
        if not deleted:
            raise ApiError(404, "not_found", "Document not found.")
        return Response({"deleted": True, "id": str(doc_id)})


class AiQueryView(APIView):
    def post(self, request):
        query = request.data.get("query")
        if not isinstance(query, str) or not query.strip() or len(query.strip()) > 1000:
            raise ApiError(
                400, "invalid_request", "query must be 1 to 1000 characters."
            )
        result = query_ai_rag(
            request.user,
            query.strip(),
            top_k=request.data.get("topK"),
            system_prompt=request.data.get("systemPrompt"),
        )
        return Response(result)
