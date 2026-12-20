from django.conf import settings
from django.db import models


class SupportTicket(models.Model):
    class Status(models.TextChoices):
        OPEN = "open", "Open"
        IN_PROGRESS = "in_progress", "In progress"
        RESOLVED = "resolved", "Resolved"
        CLOSED = "closed", "Closed"

    class Priority(models.TextChoices):
        LOW = "low", "Low"
        MEDIUM = "medium", "Medium"
        HIGH = "high", "High"
        URGENT = "urgent", "Urgent"

    subject = models.CharField(max_length=160)
    description = models.TextField(max_length=4000)
    status = models.CharField(max_length=20, choices=Status, default=Status.OPEN)
    priority = models.CharField(
        max_length=16, choices=Priority, default=Priority.MEDIUM
    )
    requester = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="requested_tickets",
    )
    assigned_to_id = models.CharField(max_length=64, blank=True, null=True)
    assigned_to_name = models.CharField(max_length=150, blank=True, null=True)
    staff_notes = models.TextField(max_length=2000, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at", "-pk"]

    def to_payload(self):
        return {
            "id": str(self.pk),
            "subject": self.subject,
            "description": self.description,
            "status": self.status,
            "priority": self.priority,
            "requesterId": str(self.requester_id),
            "requesterName": self.requester.get_full_name()
            or self.requester.get_username(),
            "assignedToId": self.assigned_to_id,
            "assignedToName": self.assigned_to_name,
            "staffNotes": self.staff_notes,
            "createdAt": self.created_at.isoformat().replace("+00:00", "Z"),
            "updatedAt": self.updated_at.isoformat().replace("+00:00", "Z"),
        }
