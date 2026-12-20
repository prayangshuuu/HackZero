import uuid

from django.conf import settings
from django.db import models


class Subscription(models.Model):
    owner = models.OneToOneField(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="subscription"
    )
    plan_id = models.CharField(max_length=32, default="free")
    status = models.CharField(max_length=24, default="active")
    current_period_end = models.DateTimeField()
    updated_at = models.DateTimeField(auto_now=True)


class Invoice(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="invoices"
    )
    invoice_number = models.CharField(max_length=40, unique=True)
    plan_id = models.CharField(max_length=32)
    plan_name = models.CharField(max_length=64)
    amount_cents = models.PositiveIntegerField()
    currency = models.CharField(max_length=8, default="USD")
    status = models.CharField(max_length=24, default="paid")
    issued_at = models.DateTimeField(auto_now_add=True)
    due_at = models.DateTimeField()

    class Meta:
        ordering = ["-issued_at"]
