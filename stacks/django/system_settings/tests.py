from django.contrib.auth import get_user_model
from django.test import TestCase


class SystemSettingsTests(TestCase):
    def test_settings_api_read_and_admin_update(self):
        user_model = get_user_model()
        member = user_model.objects.create_user(
            username="member_s", password="secret-password-1"
        )
        staff = user_model.objects.create_user(
            username="staff_s", password="secret-password-1", is_staff=True
        )
        member_tok = self.client.post(
            "/api/v1/auth/token",
            data={
                "intent": "password",
                "login": member.username,
                "password": "secret-password-1",
            },
            content_type="application/json",
        ).json()["token"]
        staff_tok = self.client.post(
            "/api/v1/auth/token",
            data={
                "intent": "password",
                "login": staff.username,
                "password": "secret-password-1",
            },
            content_type="application/json",
        ).json()["token"]

        res_get = self.client.get(
            "/api/v1/settings",
            HTTP_AUTHORIZATION=f"Bearer {member_tok}",
        )
        self.assertEqual(res_get.status_code, 200)
        self.assertEqual(res_get.json()["settings"]["appName"], "HackZero")

        res_denied = self.client.patch(
            "/api/v1/settings",
            data={"appName": "Nope"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {member_tok}",
        )
        self.assertEqual(res_denied.status_code, 403)

        res_ok = self.client.patch(
            "/api/v1/settings",
            data={
                "appName": "HackZero Pro",
                "maintenanceMode": True,
                "integrations": {"webhooksEnabled": True},
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {staff_tok}",
        )
        self.assertEqual(res_ok.status_code, 200)
        payload = res_ok.json()["settings"]
        self.assertEqual(payload["appName"], "HackZero Pro")
        self.assertTrue(payload["maintenanceMode"])
        self.assertTrue(payload["integrations"]["webhooksEnabled"])
