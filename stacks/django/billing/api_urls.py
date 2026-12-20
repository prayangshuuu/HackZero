from django.urls import path

from . import api

urlpatterns = [
    path("billing/plans", api.BillingPlansView.as_view(), name="api-billing-plans"),
    path(
        "billing/subscription",
        api.BillingSubscriptionView.as_view(),
        name="api-billing-subscription",
    ),
    path(
        "billing/invoices",
        api.BillingInvoicesView.as_view(),
        name="api-billing-invoices",
    ),
    path(
        "billing/invoices/<uuid:invoice_id>",
        api.BillingInvoiceDetailView.as_view(),
        name="api-billing-invoice-detail",
    ),
]
