from django.contrib.auth import get_user_model
from django.test import TestCase


class SupportTicketsTests(TestCase):
    def test_support_tickets_api_ownership_and_staff_assignment(self):
        user_model = get_user_model()
        member1 = user_model.objects.create_user(
            username="member_t1", password="secret-password-1"
        )
        member2 = user_model.objects.create_user(
            username="member_t2", password="secret-password-1"
        )
        staff = user_model.objects.create_user(
            username="staff_t", password="secret-password-1", is_staff=True
        )
        tok1 = self.client.post(
            "/api/v1/auth/token",
            data={
                "intent": "password",
                "login": member1.username,
                "password": "secret-password-1",
            },
            content_type="application/json",
        ).json()["token"]
        tok2 = self.client.post(
            "/api/v1/auth/token",
            data={
                "intent": "password",
                "login": member2.username,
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

        created = self.client.post(
            "/api/v1/support-tickets",
            data={
                "subject": "API question",
                "description": "How to auth?",
                "priority": "high",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {tok1}",
        )
        self.assertEqual(created.status_code, 201)
        tid = created.json()["ticket"]["id"]

        other_read = self.client.get(
            f"/api/v1/support-tickets/{tid}",
            HTTP_AUTHORIZATION=f"Bearer {tok2}",
        )
        self.assertEqual(other_read.status_code, 403)

        member_close = self.client.patch(
            f"/api/v1/support-tickets/{tid}",
            data={"status": "closed"},
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {tok1}",
        )
        self.assertEqual(member_close.status_code, 403)

        assigned = self.client.patch(
            f"/api/v1/support-tickets/{tid}",
            data={
                "status": "in_progress",
                "assignedToId": str(staff.pk),
                "assignedToName": staff.username,
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {staff_tok}",
        )
        self.assertEqual(assigned.status_code, 200)
        self.assertEqual(assigned.json()["ticket"]["status"], "in_progress")
        self.assertEqual(assigned.json()["ticket"]["assignedToName"], staff.username)

        denied_delete = self.client.delete(
            f"/api/v1/support-tickets/{tid}", HTTP_AUTHORIZATION=f"Bearer {tok2}"
        )
        self.assertEqual(denied_delete.status_code, 403)
        deleted = self.client.delete(
            f"/api/v1/support-tickets/{tid}", HTTP_AUTHORIZATION=f"Bearer {tok1}"
        )
        self.assertEqual(deleted.status_code, 204)
        self.assertEqual(
            self.client.get(
                f"/api/v1/support-tickets/{tid}", HTTP_AUTHORIZATION=f"Bearer {tok1}"
            ).status_code,
            404,
        )
