from django.contrib.auth import get_user_model
from django.test import TestCase

from system_settings.models import SystemSettings
from tokens.models import ApiToken


class MaintenanceTests(TestCase):
    def test_web_maintenance_preserves_staff_login_and_recovery(self):
        users = get_user_model().objects
        member = users.create_user("member")
        demo = users.create_user("demo", is_staff=True)
        admin = users.create_user("admin", password="test-password", is_staff=True)
        SystemSettings.objects.create(pk=1, maintenance_mode=True)
        self.assertContains(
            self.client.get("/"), "Scheduled maintenance", status_code=503
        )
        self.assertEqual(self.client.get("/health").status_code, 200)
        self.assertEqual(self.client.get("/sign-in/").status_code, 200)
        for user in (member, demo):
            self.client.force_login(user)
            response = self.client.get("/dashboard/")
            self.assertEqual(response.status_code, 503)
            self.assertEqual(response.headers["Cache-Control"], "no-store")
        self.client.force_login(admin)
        self.assertEqual(self.client.get("/dashboard/operator/").status_code, 200)
        self.assertEqual(
            self.client.post("/dashboard/settings/reset/").status_code, 302
        )
        self.client.force_login(member)
        self.assertEqual(self.client.get("/dashboard/").status_code, 200)

    def test_api_maintenance_preserves_health_staff_and_token_revocation(self):
        users = get_user_model().objects
        member_key, _ = ApiToken.issue(users.create_user("member"))
        admin_key, _ = ApiToken.issue(
            users.create_user("admin", password="test-password", is_staff=True)
        )
        SystemSettings.objects.create(pk=1, maintenance_mode=True)
        member = {"HTTP_AUTHORIZATION": f"Bearer {member_key}"}
        admin = {"HTTP_AUTHORIZATION": f"Bearer {admin_key}"}
        response = self.client.get("/api/v1/me", **member)
        self.assertEqual(response.status_code, 503)
        self.assertEqual(response.json()["error"]["code"], "maintenance")
        self.client.force_login(users.get(username="admin"))
        self.assertEqual(self.client.get("/api/v1/me", **member).status_code, 503)
        self.assertEqual(self.client.get("/api/v1/me", **admin).status_code, 200)
        self.assertEqual(self.client.get("/api/v1/health").status_code, 200)
        self.assertEqual(
            self.client.delete("/api/v1/auth/token", **member).status_code, 204
        )
