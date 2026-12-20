from django.conf import settings
from django.db import models


class Project(models.Model):
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    title = models.CharField(max_length=100)
    notes = models.TextField(max_length=1000, blank=True)

    class Meta:
        ordering = ["-pk"]


class StoredFile(models.Model):
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    name = models.CharField(max_length=100)
    content = models.BinaryField(editable=False)

    class Meta:
        ordering = ["-pk"]


class Notification(models.Model):
    class Kind(models.TextChoices):
        FILE = "file", "File uploaded"
        PREVIEW = "preview", "Email preview"
        DELIVERY = "delivery", "Email delivery"

    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    kind = models.CharField(max_length=12, choices=Kind)
    text = models.CharField(max_length=500)
    read = models.BooleanField(default=False)

    class Meta:
        ordering = ["-pk"]
