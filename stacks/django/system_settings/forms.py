from django import forms

from .models import SystemSettings


class SystemSettingsForm(forms.ModelForm):
    tagline = forms.CharField(max_length=160, required=False)
    primary_color = forms.RegexField(r"\A#[0-9a-fA-F]{6}\Z", max_length=7)

    class Meta:
        model = SystemSettings
        fields = (
            "app_name",
            "tagline",
            "primary_color",
            "support_email",
            "maintenance_mode",
            "allow_demo_access",
            "webhooks_enabled",
        )
