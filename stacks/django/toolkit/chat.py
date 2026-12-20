import json
import os
from http.client import HTTPException, HTTPSConnection

from django import forms
from django.contrib.auth.decorators import login_required
from django.core.cache import cache
from django.core.exceptions import PermissionDenied
from django.shortcuts import render
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_http_methods


class ChatForm(forms.Form):
    message = forms.CharField(max_length=1000, widget=forms.Textarea(attrs={"rows": 4}))


def provider_config():
    token = os.environ.get("OPENAI_API_KEY")
    model = os.environ.get("DJANGO_OPENAI_MODEL")
    return (token, model) if token and model else None


def local_reply(message):
    if "test" in message.casefold():
        return "Test the main workflow, a rejected input, and access from another workspace."
    if "demo" in message.casefold() or "pitch" in message.casefold():
        return "Show the problem, one working workflow, and what the audience can try next."
    return "Pick one short user workflow. Write the acceptance checks, then build and verify it end to end."


def provider_reply(config, message):
    key, model = config
    connection = HTTPSConnection("api.openai.com", timeout=10)
    try:
        connection.request(
            "POST",
            "/v1/responses",
            json.dumps(
                {
                    "model": model,
                    "input": message,
                    "instructions": "Give concise, practical software project planning advice.",
                    "store": False,
                    "max_output_tokens": 350,
                }
            ),
            {"Authorization": f"Bearer {key}", "Content-Type": "application/json"},
        )
        response = connection.getresponse()
        if response.status != 200:
            return None
        payload = response.read(65537)
        if len(payload) > 65536:
            return None
        parts = (
            content["text"]
            for item in json.loads(payload)["output"]
            if item["type"] == "message"
            for content in item["content"]
            if content["type"] == "output_text" and isinstance(content.get("text"), str)
        )
        return "\n".join(parts).strip()[:4000] or None
    except (OSError, HTTPException, TypeError, ValueError, KeyError):
        return None
    finally:
        connection.close()


@require_http_methods(["GET", "HEAD", "POST"])
@never_cache
@login_required
def chat(request):
    config = provider_config() if request.user.is_staff else None
    form = ChatForm(request.POST if request.method == "POST" else None)
    reply = None
    status = 200
    if request.method == "POST":
        intent = request.POST.get("mode")
        if intent not in {"local", "provider"} or (intent == "provider" and not config):
            raise PermissionDenied
        if not form.is_valid():
            status = 400
        elif intent == "local":
            reply = local_reply(form.cleaned_data["message"])
        else:
            key = f"toolkit-chat:{request.user.pk}"
            if not cache.add(key, True, timeout=15):
                form.add_error(None, "Wait 15 seconds before another provider request.")
                status = 429
            else:
                reply = provider_reply(config, form.cleaned_data["message"])
                if reply is None:
                    form.add_error(
                        None, "The provider did not return a reply. Try local guidance."
                    )
                    status = 502
    return render(
        request,
        "toolkit/chat.html",
        {
            "form": form,
            "reply": reply,
            "provider_enabled": config is not None,
        },
        status=status,
    )
