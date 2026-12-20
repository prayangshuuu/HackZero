from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from hackzero.api import ApiError

from .catalog import (
    BILLING_PLANS,
    find_plan,
    get_subscription,
    serialize_invoice,
    subscribe_to_plan,
)
from .models import Invoice


class BillingPlansView(APIView):
    def get(self, request):
        return Response({"plans": BILLING_PLANS})


class BillingSubscriptionView(APIView):
    def get(self, request):
        return Response({"subscription": get_subscription(request.user)})

    def post(self, request):
        plan_id = request.data.get("planId")
        if not isinstance(plan_id, str) or not find_plan(plan_id.strip()):
            raise ApiError(400, "invalid_request", "A valid planId is required.")
        sub, inv = subscribe_to_plan(request.user, plan_id.strip())
        return Response(
            {"subscription": sub, "invoice": inv}, status=status.HTTP_201_CREATED
        )


class BillingInvoicesView(APIView):
    def get(self, request):
        invoices = Invoice.objects.filter(owner=request.user)[:50]
        return Response({"invoices": [serialize_invoice(inv) for inv in invoices]})


class BillingInvoiceDetailView(APIView):
    def get(self, request, invoice_id):
        inv = Invoice.objects.filter(id=invoice_id, owner=request.user).first()
        if inv is None:
            raise ApiError(404, "not_found", "Invoice not found.")
        return Response({"invoice": serialize_invoice(inv)})
