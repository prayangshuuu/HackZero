from django.contrib.auth import logout, update_session_auth_hash
from django.contrib.auth.decorators import login_required
from django.contrib.auth.forms import PasswordChangeForm
from django.core.exceptions import PermissionDenied
from django.db import IntegrityError, transaction
from django.shortcuts import redirect, render
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_http_methods

from tokens.models import ApiToken

from .forms import AccountInformationForm, DeleteAccountForm


@require_http_methods(["GET", "POST"])
@never_cache
@login_required
def information(request):
    form = AccountInformationForm(
        request.POST if request.method == "POST" else None, instance=request.user
    )
    if form.is_valid():
        form.save()
        return redirect("account_profile:information")
    return render(request, "account_profile/information.html", {"form": form})


@require_http_methods(["GET", "POST"])
@never_cache
@login_required
def security(request):
    form = PasswordChangeForm(
        request.user, request.POST if request.method == "POST" else None
    )
    if form.is_valid():
        with transaction.atomic():
            user = form.save()
            ApiToken.objects.filter(user=user).delete()
        update_session_auth_hash(request, user)
        return redirect("account_profile:security")
    return render(request, "account_profile/security.html", {"form": form})


@require_http_methods(["GET", "POST"])
@never_cache
@login_required
def destroy(request):
    if request.user.is_staff:
        raise PermissionDenied
    form = DeleteAccountForm(
        request.user, request.POST if request.method == "POST" else None
    )
    if form.is_valid():
        try:
            with transaction.atomic():
                request.user.delete()
        except IntegrityError:
            form.add_error(None, "This account has retained records. Contact support.")
        else:
            logout(request)
            return redirect("home")
    return render(request, "account_profile/delete.html", {"form": form})
