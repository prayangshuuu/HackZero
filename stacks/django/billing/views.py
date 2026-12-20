from django.contrib.auth.decorators import login_required
from django.shortcuts import redirect, render
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_http_methods

from .catalog import BILLING_PLANS, find_plan, get_subscription, subscribe_to_plan
from .models import Invoice


@require_http_methods(["GET", "HEAD", "POST"])
@never_cache
@login_required
def index(request):
    message = ""
    status_code = 200
    if request.method == "POST":
        plan_id = request.POST.get("plan_id", "").strip()
        if find_plan(plan_id):
            subscribe_to_plan(request.user, plan_id)
            return redirect("billing:index")
        message = "Unknown billing plan."
        status_code = 400

    return render(
        request,
        "billing/index.html",
        {
            "plans": BILLING_PLANS,
            "subscription": get_subscription(request.user),
            "invoices": Invoice.objects.filter(owner=request.user)[:50],
            "message": message,
        },
        status=status_code,
    )
