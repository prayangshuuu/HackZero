import os
import secrets
from datetime import timedelta

from django.utils import timezone

from .models import Invoice, Subscription

BILLING_PLANS = [
    {
        "id": "free",
        "name": "Free",
        "priceCents": 0,
        "currency": "USD",
        "interval": "month",
        "features": ["Core workspace", "Local demo mode", "Community support"],
    },
    {
        "id": "starter",
        "name": "Starter",
        "priceCents": 1900,
        "currency": "USD",
        "interval": "month",
        "features": ["10 workspaces", "Priority support", "Custom exports"],
    },
    {
        "id": "pro",
        "name": "Pro",
        "priceCents": 4900,
        "currency": "USD",
        "interval": "month",
        "features": ["Unlimited workspaces", "Audit logs", "SLA support"],
    },
]


def find_plan(plan_id: str) -> dict | None:
    return next((p for p in BILLING_PLANS if p["id"] == plan_id), None)


def billing_mode() -> str:
    return "stripe" if os.environ.get("STRIPE_SECRET_KEY", "").strip() else "demo"


def get_subscription(user) -> dict:
    sub = Subscription.objects.filter(owner=user).first()
    if sub is None:
        return {
            "planId": "free",
            "planName": "Free",
            "status": "active",
            "currentPeriodEnd": (timezone.now() + timedelta(days=30))
            .isoformat()
            .replace("+00:00", "Z"),
            "mode": billing_mode(),
        }
    plan = find_plan(sub.plan_id) or BILLING_PLANS[0]
    return {
        "planId": plan["id"],
        "planName": plan["name"],
        "status": sub.status,
        "currentPeriodEnd": sub.current_period_end.isoformat().replace("+00:00", "Z"),
        "mode": billing_mode(),
    }


def serialize_invoice(inv: Invoice) -> dict:
    return {
        "id": str(inv.id),
        "invoiceNumber": inv.invoice_number,
        "planId": inv.plan_id,
        "planName": inv.plan_name,
        "amountCents": inv.amount_cents,
        "currency": inv.currency,
        "status": inv.status,
        "issuedAt": inv.issued_at.isoformat().replace("+00:00", "Z"),
        "dueAt": inv.due_at.isoformat().replace("+00:00", "Z"),
    }


def subscribe_to_plan(user, plan_id: str) -> tuple[dict, dict]:
    plan = find_plan(plan_id)
    if plan is None:
        raise ValueError("Unknown billing plan.")
    now = timezone.now()
    period_end = now + timedelta(days=30)
    due_at = now + timedelta(days=14)
    Subscription.objects.update_or_create(
        owner=user,
        defaults={
            "plan_id": plan["id"],
            "status": "active",
            "current_period_end": period_end,
        },
    )
    inv_num = f"INV-{now.year}-{secrets.token_hex(3).upper()}"
    inv = Invoice.objects.create(
        owner=user,
        invoice_number=inv_num,
        plan_id=plan["id"],
        plan_name=plan["name"],
        amount_cents=plan["priceCents"],
        currency=plan["currency"],
        status="paid",
        due_at=due_at,
    )
    return (
        {
            "planId": plan["id"],
            "planName": plan["name"],
            "status": "active",
            "currentPeriodEnd": period_end.isoformat().replace("+00:00", "Z"),
            "mode": billing_mode(),
        },
        serialize_invoice(inv),
    )
