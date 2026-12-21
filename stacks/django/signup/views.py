from django.contrib.auth import login
from django.db import IntegrityError, transaction
from django.dispatch import Signal
from django.shortcuts import redirect, render
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_http_methods

from .forms import RegistrationForm

account_registered = Signal()


@never_cache
@require_http_methods(["GET", "HEAD", "POST"])
def register(request):
    if request.user.is_authenticated:
        return redirect("dashboard")
    form = RegistrationForm(request.POST if request.method == "POST" else None)
    if request.method == "POST" and form.is_valid():
        try:
            with transaction.atomic():
                user = form.save()
                account_registered.send(
                    sender=RegistrationForm, user=user, request=request
                )
        except IntegrityError:
            form.add_error(
                None,
                "The account could not be created. Check the username and try again.",
            )
        else:
            login(request, user)
            return redirect("dashboard")
    return render(request, "signup/register.html", {"form": form})
