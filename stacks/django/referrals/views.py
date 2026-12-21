from secrets import token_urlsafe
from urllib.parse import urlencode

from django import forms
from django.contrib.auth.decorators import login_required
from django.core.exceptions import PermissionDenied
from django.db.models import Count
from django.shortcuts import get_object_or_404, redirect, render
from django.urls import reverse
from django.utils import timezone
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_http_methods, require_POST

from .models import ReferralLink


class ReferralForm(forms.Form):
    label = forms.CharField(max_length=120)


def active_links(user):
    if not user.has_usable_password():
        raise PermissionDenied
    return ReferralLink.objects.filter(owner=user, revoked_at=None)


@login_required
@never_cache
@require_http_methods(["GET", "HEAD", "POST"])
def index(request):
    links = active_links(request.user)
    form = ReferralForm(request.POST if request.method == "POST" else None)
    if request.method == "POST" and form.is_valid():
        link = links.create(
            owner=request.user, label=form.cleaned_data["label"], code=token_urlsafe(18)
        )
        return redirect("referrals:edit", pk=link.pk)
    return render(
        request,
        "referrals/index.html",
        {
            "form": form,
            "links": links.annotate(signup_count=Count("signups")).order_by(
                "-created_at"
            ),
        },
    )


@login_required
@never_cache
@require_http_methods(["GET", "HEAD", "POST"])
def edit(request, pk):
    links = active_links(request.user)
    link = get_object_or_404(links, pk=pk)
    form = ReferralForm(
        request.POST if request.method == "POST" else None,
        initial={"label": link.label},
    )
    if request.method == "POST" and form.is_valid():
        links.filter(pk=pk).update(label=form.cleaned_data["label"])
        return redirect("referrals:edit", pk=pk)
    share_url = request.build_absolute_uri(
        reverse("signup:register") + "?" + urlencode({"ref": link.code})
    )
    return render(
        request,
        "referrals/edit.html",
        {"link": link, "form": form, "share_url": share_url},
    )


@login_required
@never_cache
@require_POST
def revoke(request, pk):
    links = active_links(request.user)
    link = get_object_or_404(links, pk=pk)
    links.filter(pk=link.pk).update(revoked_at=timezone.now())
    return redirect("referrals:index")
