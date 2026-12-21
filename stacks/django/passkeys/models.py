from django.conf import settings
from django.db import models


class PasskeyCredential(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="passkeys",
    )
    name = models.CharField(max_length=80, default="Passkey")
    credential_id = models.TextField(unique=True)
    public_key_x = models.CharField(max_length=64)
    public_key_y = models.CharField(max_length=64)
    public_key = models.BinaryField(null=True)
    sign_count = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-id"]

    def __str__(self) -> str:
        return f"{self.name} ({self.user_id})"


class PasskeyChallenge(models.Model):
    challenge = models.CharField(max_length=128, primary_key=True)
    purpose = models.CharField(max_length=16)
    owner = models.CharField(max_length=32)
    expires_at = models.DateTimeField(db_index=True)
