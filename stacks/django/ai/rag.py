import json
import os
import re
from http.client import HTTPConnection, HTTPException, HTTPSConnection
from urllib.parse import urlparse

from .models import AiConfig, AiDocument

DEFAULT_SYSTEM_PROMPT = (
    "Answer the query using only the pulled context. Cite source titles when available."
)


def validate_ai_url(raw: str) -> str:
    trimmed = raw.strip().rstrip("/")
    if not trimmed:
        return ""
    parsed = urlparse(trimmed)
    is_https = parsed.scheme == "https" and bool(parsed.netloc)
    is_local_http = parsed.scheme == "http" and parsed.hostname in {
        "localhost",
        "127.0.0.1",
    }
    if not is_https and not is_local_http:
        raise ValueError(
            "AI API URL must use https:// or http://localhost / http://127.0.0.1."
        )
    return trimmed


def _mask_key(key: str) -> str:
    if not key:
        return ""
    if len(key) <= 6:
        return "****"
    return f"****{key[-4:]}"


def _clamp_float(value, low: float, high: float, fallback: float) -> float:
    try:
        num = float(value)
    except (TypeError, ValueError):
        return fallback
    return max(low, min(high, num))


def _clamp_int(value, low: int, high: int, fallback: int) -> int:
    try:
        num = int(value)
    except (TypeError, ValueError):
        return fallback
    return max(low, min(high, num))


def _env_defaults():
    return {
        "api_url": os.environ.get("AI_API_URL", "").strip().rstrip("/"),
        "api_key": (
            os.environ.get("AI_API_KEY") or os.environ.get("OPENAI_API_KEY") or ""
        ).strip(),
        "model": (
            os.environ.get("AI_MODEL")
            or os.environ.get("DJANGO_OPENAI_MODEL")
            or "local-rag"
        ).strip(),
    }


def _resolved_config(user):
    env = _env_defaults()
    cfg = AiConfig.objects.filter(owner=user).first()
    if cfg is None:
        return {
            "api_url": env["api_url"],
            "api_key": env["api_key"],
            "model": env["model"] or "local-rag",
            "system_prompt": DEFAULT_SYSTEM_PROMPT,
            "temperature": 0.2,
            "max_tokens": 400,
            "top_k": 3,
        }
    return {
        "api_url": cfg.api_url or env["api_url"],
        "api_key": cfg.api_key or env["api_key"],
        "model": cfg.model or env["model"] or "local-rag",
        "system_prompt": cfg.system_prompt or DEFAULT_SYSTEM_PROMPT,
        "temperature": cfg.temperature,
        "max_tokens": cfg.max_tokens,
        "top_k": cfg.top_k,
    }


def get_ai_config(user) -> dict:
    cfg = _resolved_config(user)
    has_key = bool(cfg["api_key"])
    mode = "provider" if cfg["api_url"] and has_key else "local"
    return {
        "apiUrl": cfg["api_url"],
        "model": cfg["model"],
        "hasApiKey": has_key,
        "apiKeyPreview": _mask_key(cfg["api_key"]),
        "systemPrompt": cfg["system_prompt"],
        "temperature": cfg["temperature"],
        "maxTokens": cfg["max_tokens"],
        "topK": cfg["top_k"],
        "mode": mode,
    }


def update_ai_config(user, patch: dict) -> dict:
    current = _resolved_config(user)
    api_url = (
        validate_ai_url(str(patch.get("apiUrl") or ""))
        if "apiUrl" in patch
        else current["api_url"]
    )
    api_key = current["api_key"]
    if patch.get("clearApiKey") is True:
        api_key = ""
    elif isinstance(patch.get("apiKey"), str) and patch["apiKey"].strip():
        api_key = patch["apiKey"].strip()[:256]

    model_raw = patch.get("model")
    model = (
        model_raw.strip()[:120]
        if isinstance(model_raw, str) and model_raw.strip()
        else current["model"]
    )
    prompt_raw = patch.get("systemPrompt")
    system_prompt = (
        prompt_raw.strip()[:1000]
        if isinstance(prompt_raw, str) and prompt_raw.strip()
        else current["system_prompt"]
    )
    temperature = _clamp_float(
        patch.get("temperature"), 0.0, 2.0, current["temperature"]
    )
    max_tokens = _clamp_int(patch.get("maxTokens"), 64, 4096, current["max_tokens"])
    top_k = _clamp_int(patch.get("topK"), 1, 10, current["top_k"])

    AiConfig.objects.update_or_create(
        owner=user,
        defaults={
            "api_url": api_url,
            "api_key": api_key,
            "model": model,
            "system_prompt": system_prompt,
            "temperature": temperature,
            "max_tokens": max_tokens,
            "top_k": top_k,
        },
    )
    return get_ai_config(user)


def serialize_document(doc: AiDocument) -> dict:
    return {
        "id": str(doc.id),
        "title": doc.title,
        "source": doc.source,
        "content": doc.content,
        "excerpt": doc.content[:180],
        "createdAt": doc.created_at.isoformat().replace("+00:00", "Z"),
    }


def pull_relevant_documents(user, query: str, top_k: int) -> list[dict]:
    terms = list(
        dict.fromkeys(t for t in re.split(r"[^a-z0-9]+", query.lower()) if len(t) >= 2)
    )
    if not terms:
        return []
    scored = []
    for doc in AiDocument.objects.filter(owner=user)[:100]:
        title_lower = doc.title.lower()
        body_lower = doc.content.lower()
        score = 0
        for term in terms:
            if term in title_lower:
                score += 2
            if term in body_lower:
                score += 1
        if score > 0:
            scored.append(
                {
                    "id": str(doc.id),
                    "title": doc.title,
                    "source": doc.source,
                    "score": score,
                    "excerpt": doc.content[:220],
                }
            )
    scored.sort(key=lambda item: item["score"], reverse=True)
    return scored[:top_k]


def provider_rag_reply(
    api_url: str,
    api_key: str,
    model: str,
    system_prompt: str,
    query: str,
    sources: list[dict],
    temperature: float,
    max_tokens: int,
) -> str | None:
    parsed = urlparse(api_url)
    base_path = parsed.path.rstrip("/")
    endpoint = f"{base_path}/chat/completions"
    context_block = (
        "\n\n".join(
            f"[{i + 1}] {s['title']} ({s['source']}):\n{s['excerpt']}"
            for i, s in enumerate(sources)
        )
        if sources
        else "No indexed documents matched the query."
    )
    conn_cls = HTTPSConnection if parsed.scheme == "https" else HTTPConnection
    conn = conn_cls(parsed.netloc, timeout=10)
    try:
        conn.request(
            "POST",
            endpoint,
            json.dumps(
                {
                    "model": model,
                    "temperature": temperature,
                    "max_tokens": max_tokens,
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {
                            "role": "user",
                            "content": f"Context:\n{context_block}\n\nQuery: {query}",
                        },
                    ],
                }
            ),
            {
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
            },
        )
        res = conn.getresponse()
        if res.status != 200:
            return None
        payload = res.read(65537)
        if len(payload) > 65536:
            return None
        data = json.loads(payload)
        text = data["choices"][0]["message"]["content"]
        return text.strip()[:4000] if isinstance(text, str) and text.strip() else None
    except (OSError, HTTPException, TypeError, ValueError, KeyError, IndexError):
        return None
    finally:
        conn.close()


def query_ai_rag(user, query: str, top_k=None, system_prompt=None) -> dict:
    cfg = _resolved_config(user)
    resolved_top_k = _clamp_int(top_k, 1, 10, cfg["top_k"])
    resolved_prompt = (
        system_prompt.strip()[:1000]
        if isinstance(system_prompt, str) and system_prompt.strip()
        else cfg["system_prompt"]
    )
    sources = pull_relevant_documents(user, query, resolved_top_k)

    if cfg["api_url"] and cfg["api_key"]:
        answer = provider_rag_reply(
            cfg["api_url"],
            cfg["api_key"],
            cfg["model"],
            resolved_prompt,
            query,
            sources,
            cfg["temperature"],
            cfg["max_tokens"],
        )
        if answer is not None:
            return {
                "answer": answer,
                "mode": "provider",
                "model": cfg["model"],
                "sources": sources,
            }

    if sources:
        summary = " | ".join(f"[{s['title']}] {s['excerpt']}" for s in sources)
        answer = f'Pulled {len(sources)} source(s) for "{query}": {summary}'
    else:
        answer = (
            f'No indexed documents matched "{query}". '
            "Index documents first or configure an AI provider URL and key."
        )
    return {
        "answer": answer,
        "mode": "local",
        "model": cfg["model"] or "local-rag",
        "sources": sources,
    }
