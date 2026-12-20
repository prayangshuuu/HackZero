from django.contrib.auth import get_user_model
from django.test import TestCase


class DashboardsTests(TestCase):
    def test_role_based_dashboards_api(self):
        user_model = get_user_model()
        member = user_model.objects.create_user(
            username="member1", password="secret-password-1"
        )
        staff = user_model.objects.create_user(
            username="staff1", password="secret-password-1", is_staff=True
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

        res_user = self.client.get(
            "/api/v1/dashboards/user",
            HTTP_AUTHORIZATION=f"Bearer {member_tok}",
        )
        self.assertEqual(res_user.status_code, 200)
        self.assertEqual(res_user.json()["role"], "user")

        res_denied = self.client.get(
            "/api/v1/dashboards/admin",
            HTTP_AUTHORIZATION=f"Bearer {member_tok}",
        )
        self.assertEqual(res_denied.status_code, 403)

        staff_tok = self.client.post(
            "/api/v1/auth/token",
            data={
                "intent": "password",
                "login": staff.username,
                "password": "secret-password-1",
            },
            content_type="application/json",
        ).json()["token"]

        res_admin = self.client.get(
            "/api/v1/dashboards/admin",
            HTTP_AUTHORIZATION=f"Bearer {staff_tok}",
        )
        self.assertEqual(res_admin.status_code, 200)
        self.assertEqual(res_admin.json()["role"], "admin")
