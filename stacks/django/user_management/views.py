from functools import wraps

from django.contrib.auth import get_user_model
from django.contrib.auth.decorators import login_required
from django.core.exceptions import PermissionDenied
from django.core.paginator import Paginator
from django.db import IntegrityError, transaction
from django.db.models import Q
from django.http import Http404
from django.shortcuts import get_object_or_404, redirect, render
from django.views.decorators.cache import never_cache
from django.views.decorators.http import (
    require_http_methods,
    require_POST,
    require_safe,
)

from tokens.models import ApiToken

from .forms import ManagedUserForm

User = get_user_model()


def platform_staff(view):
    @login_required
    @never_cache
    @wraps(view)
    def guarded(request, *args, **kwargs):
        if not request.user.is_staff or not request.user.has_usable_password():
            raise PermissionDenied
        return view(request, *args, **kwargs)

    return guarded


def permanent_accounts():
    return User.objects.exclude(password__startswith="!")


def managed_account(request, pk, *, edit=False):
    account = get_object_or_404(permanent_accounts(), pk=pk)
    if edit and (account == request.user or account.is_superuser):
        raise PermissionDenied
    if account.is_superuser and not request.user.is_superuser:
        raise Http404
    return account


@require_safe
@platform_staff
def index(request):
    search = request.GET.get("search", "")[:100].strip()
    role = request.GET.get("role", "")
    accounts = permanent_accounts().order_by("-id")
    if not request.user.is_superuser:
        accounts = accounts.filter(is_superuser=False)
    if search:
        accounts = accounts.filter(
            Q(username__icontains=search)
            | Q(email__icontains=search)
            | Q(first_name__icontains=search)
            | Q(last_name__icontains=search)
        )
    if role in {"staff", "member"}:
        accounts = accounts.filter(is_staff=role == "staff")
    page = Paginator(accounts, 25).get_page(request.GET.get("page"))
    return render(
        request,
        "user_management/index.html",
        {"page": page, "search": search, "role": role},
    )


@require_safe
@platform_staff
def show(request, pk):
    return render(
        request,
        "user_management/show.html",
        {"managed_user": managed_account(request, pk)},
    )


@require_http_methods(["GET", "POST"])
@platform_staff
def form(request, pk=None):
    account = managed_account(request, pk, edit=True) if pk else None
    form = ManagedUserForm(
        request.POST if request.method == "POST" else None, instance=account
    )
    if form.is_valid():
        try:
            with transaction.atomic():
                operator = get_object_or_404(
                    User.objects.select_for_update(), pk=request.user.pk
                )
                if not operator.is_staff or not operator.is_active:
                    raise PermissionDenied
                account = form.save()
                if form.cleaned_data.get("password") or not account.is_active:
                    ApiToken.objects.filter(user=account).delete()
        except IntegrityError:
            form.add_error("username", "That username is already in use.")
        else:
            return redirect("user_management:show", pk=account.pk)
    return render(
        request,
        "user_management/form.html",
        {"form": form, "managed_user": account},
    )


@require_POST
@platform_staff
def destroy(request, pk):
    if request.POST.get("confirm") != "1":
        return redirect("user_management:show", pk=pk)
    account = managed_account(request, pk, edit=True)
    try:
        with transaction.atomic():
            account.delete()
    except IntegrityError:
        return render(
            request,
            "user_management/show.html",
            {
                "managed_user": account,
                "deletion_error": "This account has retained records.",
            },
            status=409,
        )
    return redirect("user_management:index")
