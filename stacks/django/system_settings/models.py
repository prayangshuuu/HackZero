from django.db import models


class SystemSettings(models.Model):
    app_name = models.CharField(max_length=80, default="HackZero")
    tagline = models.CharField(max_length=160, default="Hackathon starter kit")
    primary_color = models.CharField(max_length=7, default="#0f172a")
    support_email = models.EmailField(max_length=254, default="support@hackzero.local")
    maintenance_mode = models.BooleanField(default=False)
    allow_demo_access = models.BooleanField(default=True)
    webhooks_enabled = models.BooleanField(default=False)
    webhook_url = models.CharField(max_length=300, blank=True, default="")
    email_notifications = models.BooleanField(default=True)
    ai_assistant_enabled = models.BooleanField(default=True)
    updated_at = models.DateTimeField(auto_now=True)

    @classmethod
    def get_solo(cls):
        obj, _ = cls.objects.get_or_create(pk=1)
        return obj

    def to_payload(self):
        return {
            "appName": self.app_name,
            "tagline": self.tagline,
            "primaryColor": self.primary_color,
            "supportEmail": self.support_email,
            "maintenanceMode": self.maintenance_mode,
            "allowDemoAccess": self.allow_demo_access,
            "integrations": {
                "webhooksEnabled": self.webhooks_enabled,
                "webhookUrl": self.webhook_url,
                "emailNotifications": self.email_notifications,
                "aiAssistantEnabled": self.ai_assistant_enabled,
            },
            "updatedAt": self.updated_at.isoformat().replace("+00:00", "Z"),
        }
