from django.db import models


class AuditLog(models.Model):
    actor_id = models.CharField(max_length=64)
    actor_name = models.CharField(max_length=150)
    actor_role = models.CharField(max_length=16, default="user")
    action = models.CharField(max_length=80)
    resource_type = models.CharField(max_length=80)
    resource_id = models.CharField(max_length=64)
    summary = models.CharField(max_length=300)
    changes = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at", "-pk"]

    def to_payload(self):
        return {
            "id": str(self.pk),
            "actorId": self.actor_id,
            "actorName": self.actor_name,
            "actorRole": "admin" if self.actor_role == "admin" else "user",
            "action": self.action,
            "resourceType": self.resource_type,
            "resourceId": self.resource_id,
            "summary": self.summary,
            "changes": self.changes if isinstance(self.changes, dict) else {},
            "createdAt": self.created_at.isoformat().replace("+00:00", "Z"),
        }
