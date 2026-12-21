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

    def test_settings_form_validates_and_only_real_staff_can_restore_defaults(self):
        from .models import SystemSettings

        users = get_user_model().objects
        staff = users.create_user(
            "settings-admin", password="a-test-password", is_staff=True
        )
        demo = users.create_user("settings-demo", is_staff=True)
        url = "/dashboard/settings/"
        reset = url + "reset/"
        form = {
            "app_name": "Custom name",
            "primary_color": "red",
            "support_email": "support@example.test",
        }

        self.client.force_login(staff)
        self.assertContains(self.client.post(url, form), "Enter a valid value")
        self.assertEqual(SystemSettings.get_solo().app_name, "HackZero")
        form["primary_color"] = "#123456"
        self.assertRedirects(self.client.post(url, form), url)
        self.assertEqual(SystemSettings.get_solo().app_name, "Custom name")
        self.assertEqual(self.client.get(reset).status_code, 405)

        self.client.force_login(demo)
        self.assertEqual(self.client.post(reset).status_code, 403)
        self.assertEqual(self.client.post(url, form).status_code, 403)
        self.client.force_login(staff)
        self.assertRedirects(self.client.post(reset), url)
        self.assertEqual(SystemSettings.get_solo().app_name, "HackZero")
