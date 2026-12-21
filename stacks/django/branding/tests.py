from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse

from system_settings.models import SystemSettings


class BrandingTests(TestCase):
    def test_staff_can_apply_and_restore_branding(self):
        users = get_user_model().objects
        demo = users.create_user("brand-demo", is_staff=True)
        staff = users.create_user(
            "brand-staff", password="test-password", is_staff=True
        )
        branding = reverse("branding:index")
        fields = {
            "app_name": "My app",
            "primary_color": "#374151",
            "support_email": "team@example.test",
        }
        self.client.force_login(demo)
        self.assertEqual(self.client.post(branding, fields).status_code, 403)
        self.client.force_login(staff)
        self.assertRedirects(self.client.post(branding, fields), branding)
        response = self.client.get("/")
        self.assertContains(response, "My app")
        self.assertContains(response, "--brand-accent: #374151")
        SystemSettings.objects.filter(pk=1).update(allow_demo_access=False)
        self.assertRedirects(self.client.post(branding, {"intent": "reset"}), branding)
        self.assertNotContains(self.client.get("/"), "My app")
        self.assertFalse(SystemSettings.get_solo().allow_demo_access)
