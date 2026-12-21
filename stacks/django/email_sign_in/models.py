from django.conf import settings
from django.db import models


class EmailSignInCode(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="email_sign_in_code",
    )
    challenge = models.CharField(max_length=36, db_index=True)
    code_hash = models.CharField(max_length=128)
    expires_at = models.DateTimeField()
    attempts = models.PositiveSmallIntegerField(default=0)

    def __str__(self) -> str:
        return f"Email code for user {self.user_id}"
