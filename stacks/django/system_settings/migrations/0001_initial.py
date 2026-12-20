from django.db import migrations, models


class Migration(migrations.Migration):
    initial = True
    dependencies = []
    operations = [
        migrations.CreateModel(
            name="SystemSettings",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True,
                        primary_key=True,
                        serialize=False,
                        verbose_name="ID",
                    ),
                ),
                ("app_name", models.CharField(default="HackZero", max_length=80)),
                (
                    "tagline",
                    models.CharField(default="Hackathon starter kit", max_length=160),
                ),
                ("primary_color", models.CharField(default="#0f172a", max_length=7)),
                (
                    "support_email",
                    models.EmailField(default="support@hackzero.local", max_length=254),
                ),
                ("maintenance_mode", models.BooleanField(default=False)),
                ("allow_demo_access", models.BooleanField(default=True)),
                ("webhooks_enabled", models.BooleanField(default=False)),
                (
                    "webhook_url",
                    models.CharField(blank=True, default="", max_length=300),
                ),
                ("email_notifications", models.BooleanField(default=True)),
                ("ai_assistant_enabled", models.BooleanField(default=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
            ],
        ),
    ]
