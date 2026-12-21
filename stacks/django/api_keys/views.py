from django.contrib.auth.decorators import login_required
from django.core.exceptions import PermissionDenied
from django.shortcuts import get_object_or_404, redirect, render
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_http_methods, require_POST

from tokens.models import ApiToken

from .forms import IssueKey, KeyLabel


def keys_for(user):
    if not user.has_usable_password():
        raise PermissionDenied
    return ApiToken.objects.filter(user=user).exclude(label="").order_by("-created_at")


@login_required
@never_cache
@require_http_methods(["GET", "HEAD", "POST"])
def index(request):
    keys = keys_for(request.user)
    form = IssueKey(request.user, request.POST if request.method == "POST" else None)
    issued_key = None
    if request.method == "POST" and form.is_valid():
        issued_key, _ = ApiToken.issue(request.user, label=form.cleaned_data["label"])
        form = IssueKey(request.user)
    return render(
        request,
        "api_keys/index.html",
        {"keys": keys, "form": form, "issued_key": issued_key},
    )


@login_required
@never_cache
@require_http_methods(["GET", "HEAD", "POST"])
def edit(request, pk):
    key = get_object_or_404(keys_for(request.user), pk=pk)
    form = KeyLabel(
        request.POST if request.method == "POST" else None, initial={"label": key.label}
    )
    if request.method == "POST" and form.is_valid():
        keys_for(request.user).filter(pk=pk).update(label=form.cleaned_data["label"])
        return redirect("api_keys:index")
    return render(request, "api_keys/edit.html", {"key": key, "form": form})


@login_required
@never_cache
@require_POST
def revoke(request, pk):
    key = get_object_or_404(keys_for(request.user), pk=pk)
    keys_for(request.user).filter(pk=key.pk).delete()
    return redirect("api_keys:index")
