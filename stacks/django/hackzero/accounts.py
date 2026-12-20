from uuid import uuid4

from django.conf import settings
from django.contrib.auth import get_user_model, login
from django.contrib.auth.decorators import login_required
from django.contrib.auth.views import LoginView
from django.core.exceptions import PermissionDenied
from django.http import Http404
from django.shortcuts import redirect, render
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_POST, require_safe


class SignIn(LoginView):
    template_name = "registration/login.html"

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context["demo_enabled"] = settings.HACKZERO_DEMO
        return context


@require_POST
@never_cache
def start_demo(request):
    if not settings.HACKZERO_DEMO:
        raise Http404
    role = request.POST.get("role", "member")
    if not request.user.is_authenticated:
        user = get_user_model().objects.create_user(
            username=f"demo-{uuid4().hex}",
            is_staff=(role == "admin"),
        )
        login(request, user)
        request.session.set_expiry(1800)
    return redirect("dashboard")


@require_safe
@never_cache
@login_required
def dashboard(request):
    return render(request, "dashboard.html")


@require_safe
@never_cache
@login_required
def operator_dashboard(request):
    if not request.user.is_staff:
        raise PermissionDenied
    return render(request, "operator.html")
