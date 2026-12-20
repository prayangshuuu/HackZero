from django.contrib.auth.decorators import login_required
from django.shortcuts import redirect, render
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_http_methods

from .models import AiDocument
from .rag import get_ai_config, query_ai_rag, update_ai_config


@require_http_methods(["GET", "HEAD", "POST"])
@never_cache
@login_required
def index(request):
    status_code = 200
    message = ""
    result = None

    if request.method == "POST":
        action = request.POST.get("action")
        if action == "config":
            try:
                update_ai_config(
                    request.user,
                    {
                        "apiUrl": request.POST.get("api_url", ""),
                        "apiKey": request.POST.get("api_key", ""),
                        "model": request.POST.get("model", ""),
                        "systemPrompt": request.POST.get("system_prompt", ""),
                        "topK": request.POST.get("top_k", 3),
                        "temperature": request.POST.get("temperature", 0.2),
                        "maxTokens": request.POST.get("max_tokens", 400),
                    },
                )
                message = "Saved AI configuration."
            except ValueError as exc:
                message = str(exc)
                status_code = 400
        elif action == "index":
            title = request.POST.get("title", "").strip()
            content = request.POST.get("content", "").strip()
            source = request.POST.get("source", "").strip() or "manual"
            if title and content:
                AiDocument.objects.create(
                    owner=request.user,
                    title=title[:160],
                    source=source[:160],
                    content=content[:12000],
                )
                return redirect("ai:index")
            message = "Title and content are required."
            status_code = 400
        elif action == "delete":
            doc_id = request.POST.get("doc_id", "").strip()
            if doc_id:
                AiDocument.objects.filter(id=doc_id, owner=request.user).delete()
            return redirect("ai:index")
        elif action == "query":
            query = request.POST.get("query", "").strip()
            if query:
                result = query_ai_rag(request.user, query)
            else:
                message = "Query is required."
                status_code = 400

    return render(
        request,
        "ai/index.html",
        {
            "config": get_ai_config(request.user),
            "documents": AiDocument.objects.filter(owner=request.user)[:100],
            "result": result,
            "message": message,
        },
        status=status_code,
    )
