from django.contrib.auth.views import LogoutView
from django.http import JsonResponse
from django.shortcuts import render
from django.urls import include, path
from django.views.decorators.http import require_safe

from . import accounts


@require_safe
def landing(request):
    return render(request, "home.html")


@require_safe
def health(request):
    return JsonResponse({"status": "ok"})


urlpatterns = [
    path("", landing, name="home"),
    path("health", health, name="health"),
    path("api/v1/", include("hackzero.api_urls")),
    path("sign-in/", accounts.SignIn.as_view(), name="signin"),
    path("sign-out/", LogoutView.as_view(), name="signout"),
    path("demo/", accounts.start_demo, name="demo"),
    path("dashboard/", accounts.dashboard, name="dashboard"),
    path("dashboard/settings/", include("system_settings.urls")),
    path("dashboard/audit-logs/", include("audit_logs.urls")),
    path("dashboard/support/", include("support_tickets.urls")),
    path("dashboard/ai/", include("ai.urls")),
    path("dashboard/operator/", accounts.operator_dashboard, name="operator"),
    path("dashboard/users/", include("user_management.urls")),
    path("dashboard/account/", include("account_profile.urls")),
    path("help/", include("help_portal.urls")),
    path("dashboard/api-keys/", include("api_keys.urls")),
    path("dashboard/branding/", include("branding.urls")),
    path("register/", include("signup.urls")),
    path("dashboard/referrals/", include("referrals.urls")),
    path("sign-in/code/", include("email_sign_in.urls")),
    path("", include("passkeys.urls")),
]

handler404 = "hackzero.api.not_found"
