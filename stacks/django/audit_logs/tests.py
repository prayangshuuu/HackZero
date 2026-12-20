from django.contrib.auth import get_user_model
from django.test import TestCase

from .models import AuditLog


class AuditLogsTests(TestCase):
    def test_audit_logs_api_admin_only(self):
        user_model = get_user_model()
        member = user_model.objects.create_user(
            username="member_a", password="secret-password-1"
        )
        staff = user_model.objects.create_user(
            username="staff_a", password="secret-password-1", is_staff=True
        )
        entry = AuditLog.objects.create(
            actor_id=str(staff.pk),
            actor_name=staff.username,
            actor_role="admin",
            action="settings.updated",
            resource_type="system_settings",
            resource_id="1",
            summary="Updated settings",
            changes={"appName": "HackZero"},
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

        res_denied = self.client.get(
            "/api/v1/audit-logs",
            HTTP_AUTHORIZATION=f"Bearer {member_tok}",
        )
        self.assertEqual(res_denied.status_code, 403)

        res_list = self.client.get(
            "/api/v1/audit-logs",
            HTTP_AUTHORIZATION=f"Bearer {staff_tok}",
        )
        self.assertEqual(res_list.status_code, 200)
        self.assertEqual(len(res_list.json()["logs"]), 1)

        res_detail = self.client.get(
            f"/api/v1/audit-logs/{entry.pk}",
            HTTP_AUTHORIZATION=f"Bearer {staff_tok}",
        )
        self.assertEqual(res_detail.status_code, 200)
        self.assertEqual(res_detail.json()["log"]["action"], "settings.updated")
