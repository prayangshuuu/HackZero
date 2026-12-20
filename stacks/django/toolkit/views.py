import json

from django import forms
from django.contrib.auth import get_user_model
from django.contrib.auth.decorators import login_required
from django.db import transaction
from django.http import HttpResponseBadRequest
from django.shortcuts import get_object_or_404, redirect, render
from django.views.decorators.cache import never_cache
from django.views.decorators.http import (
    require_http_methods,
    require_POST,
    require_safe,
)

from workspace.models import Notification, Project, StoredFile

from .models import Task


class TaskForm(forms.Form):
    title = forms.CharField(max_length=120)


class TextForm(forms.Form):
    text = forms.CharField(
        label="Text or JSON", max_length=12000, strip=False, widget=forms.Textarea
    )


@require_safe
@never_cache
@login_required
def index(request):
    owner = request.user
    metrics = {
        "Projects": Project.objects.filter(owner=owner).count(),
        "Private files": StoredFile.objects.filter(owner=owner).count(),
        "Open tasks": Task.objects.filter(owner=owner, done=False).count(),
        "Unread notifications": Notification.objects.filter(
            owner=owner, read=False
        ).count(),
    }
    return render(request, "toolkit/index.html", {"metrics": metrics})


@never_cache
def task_page(request, form, status=200):
    return render(
        request,
        "toolkit/tasks.html",
        {
            "form": form,
            "tasks": Task.objects.filter(owner=request.user),
        },
        status=status,
    )


@require_http_methods(["GET", "HEAD", "POST"])
@login_required
def tasks(request):
    if request.method != "POST":
        return task_page(request, TaskForm())
    form = TaskForm(request.POST)
    if not form.is_valid():
        return task_page(request, form, status=400)
    with transaction.atomic():
        get_user_model().objects.select_for_update().get(pk=request.user.pk)
        owned = Task.objects.filter(owner=request.user)
        if owned.count() >= 50:
            form.add_error(None, "This workspace supports up to 50 tasks.")
            return task_page(request, form, status=400)
        owned.create(owner=request.user, title=form.cleaned_data["title"])
    return redirect("toolkit:tasks")


@require_POST
@login_required
def task_action(request, pk):
    intent = request.POST.get("intent")
    if intent not in {"complete", "reopen", "delete"}:
        return HttpResponseBadRequest()
    owned = Task.objects.filter(owner=request.user)
    task = get_object_or_404(owned, pk=pk)
    if intent == "delete":
        task.delete()
    else:
        owned.filter(pk=pk).update(done=intent == "complete")
    return redirect("toolkit:tasks")


@require_http_methods(["GET", "HEAD", "POST"])
@never_cache
@login_required
def text_tools(request):
    form = TextForm(request.POST if request.method == "POST" else None)
    result = None
    if form.is_valid():
        text = form.cleaned_data["text"]
        result = {"lines": len(text.splitlines()), "words": len(text.split())}
        try:
            # Keep unusual JSON numbers and deeply nested input out of the preview.
            formatted = json.dumps(
                json.loads(text), ensure_ascii=True, indent=2, allow_nan=False
            )
            if len(formatted) <= 48000:
                result["json"] = formatted
        except (ValueError, RecursionError):
            pass
    return render(
        request,
        "toolkit/text.html",
        {"form": form, "result": result},
        status=400 if request.method == "POST" and result is None else 200,
    )
