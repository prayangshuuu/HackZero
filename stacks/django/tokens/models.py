import hashlib
import secrets
from datetime import timedelta

from django.conf import settings
from django.db import models
from django.utils import timezone

PREFIX = "hz_"


def digest(raw):
    return hashlib.sha256(raw.encode()).hexdigest()


class ApiToken(models.Model):
    """A revocable bearer token. Only its SHA-256 digest is stored."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="api_tokens"
    )
    key_hash = models.CharField(max_length=64, unique=True)
    label = models.CharField(max_length=120, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField(db_index=True)

    @classmethod
    def issue(cls, user, *, label=""):
        raw = PREFIX + secrets.token_urlsafe(32)
        lifetime = timedelta(days=settings.HACKZERO_API_TOKEN_DAYS)
        token = cls.objects.create(
            user=user,
            key_hash=digest(raw),
            label=label,
            expires_at=timezone.now() + lifetime,
        )
        return raw, token
