import uuid

from django.conf import settings
from django.db import models


class AiConfig(models.Model):
    owner = models.OneToOneField(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="ai_config"
    )
    api_url = models.CharField(max_length=300, blank=True, default="")
    api_key = models.CharField(max_length=256, blank=True, default="")
    model = models.CharField(max_length=120, blank=True, default="local-rag")
    system_prompt = models.TextField(
        blank=True,
        default="Answer the query using only the pulled context. Cite source titles when available.",
    )
    temperature = models.FloatField(default=0.2)
    max_tokens = models.PositiveIntegerField(default=400)
    top_k = models.PositiveIntegerField(default=3)
    updated_at = models.DateTimeField(auto_now=True)


class AiDocument(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="ai_documents"
    )
    title = models.CharField(max_length=160)
    source = models.CharField(max_length=160, default="manual")
    content = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
