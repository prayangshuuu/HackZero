from uuid import uuid4

from django.contrib.auth import get_user_model
from django.test import Client, TestCase, override_settings
from django.urls import reverse


class AccountTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.password = uuid4().hex
        cls.staff = get_user_model().objects.create_user(
            username="fictional-staff", password=cls.password, is_staff=True
        )
        cls.member = get_user_model().objects.create_user(
            username="fictional-member", password=cls.password
        )

    def test_dashboard_guards_anonymous_and_wrong_role(self):
        for name in ("dashboard", "operator"):
            path = reverse(name)
            self.assertRedirects(self.client.get(path), f"/sign-in/?next={path}")

        self.client.force_login(self.member)
        dashboard = self.client.get(reverse("dashboard"))
        self.assertContains(dashboard, "Quick actions")
        self.assertContains(dashboard, 'aria-label="Account navigation"')
        self.assertNotContains(dashboard, "Admin dashboard")
        self.assertEqual(self.client.get(reverse("operator")).status_code, 403)

    def test_native_sign_in_checks_credentials_and_restricts_redirects(self):
        sign_in = reverse("signin")
        denied = self.client.post(
            sign_in, {"username": self.staff.username, "password": "fictional-invalid"}
        )
        self.assertContains(denied, "correct username and password")
        self.assertNotIn("_auth_user_id", self.client.session)

        response = self.client.post(
            sign_in,
            {
                "username": self.staff.username,
                "password": self.password,
                "next": "https://example.invalid/",
            },
        )
        self.assertRedirects(response, reverse("dashboard"))
        self.assertContains(self.client.get(reverse("operator")), "Admin dashboard")

    def test_demo_is_private_and_requires_csrf(self):
        first = Client(enforce_csrf_checks=True)
        self.assertEqual(first.get(reverse("demo")).status_code, 405)
        self.assertEqual(first.post(reverse("demo")).status_code, 403)
        self.assertContains(first.get(reverse("signin")), "Demo Member")
        response = first.post(
            reverse("demo"),
            {"csrfmiddlewaretoken": first.cookies["csrftoken"].value},
        )
        self.assertRedirects(response, reverse("dashboard"))
        member_id = first.session["_auth_user_id"]
        user = get_user_model().objects.get(pk=member_id)
        self.assertFalse(user.is_staff)
        self.assertFalse(user.has_usable_password())

        second = Client()
        self.assertRedirects(second.post(reverse("demo")), reverse("dashboard"))
        self.assertNotEqual(member_id, second.session["_auth_user_id"])

    @override_settings(HACKZERO_DEMO=False)
    def test_demo_can_be_disabled(self):
        self.assertNotContains(self.client.get(reverse("signin")), "Demo Member")
        self.assertEqual(self.client.post(reverse("demo")).status_code, 404)

    def test_logout_requires_a_csrf_protected_post(self):
        client = Client(enforce_csrf_checks=True)
        client.force_login(self.staff)
        sign_out = reverse("signout")
        self.assertEqual(client.get(sign_out).status_code, 405)
        self.assertEqual(client.post(sign_out).status_code, 403)
        client.get(reverse("dashboard"))
        self.assertRedirects(
            client.post(
                sign_out, {"csrfmiddlewaretoken": client.cookies["csrftoken"].value}
            ),
            reverse("home"),
        )
        self.assertNotIn("_auth_user_id", client.session)

    def test_retired_kit_pages_and_api_endpoints_are_absent(self):
        self.client.force_login(self.member)
        dashboard = self.client.get(reverse("dashboard"))
        for label in (
            "Projects, files and notifications",
            "Role dashboards",
            "Workspace tools",
        ):
            self.assertNotContains(dashboard, label)

        for path in (
            "/dashboard/dashboards/",
            "/dashboard/workspace/",
            "/dashboard/billing/",
            "/api/v1/billing/plans",
            "/dashboard/tools/",
            "/api/v1/dashboards/user",
            "/api/v1/workspace/projects",
            "/api/v1/workspace/notifications",
            "/api/v1/toolkit/tasks",
        ):
            with self.subTest(path=path):
                self.assertEqual(self.client.get(path).status_code, 404)
