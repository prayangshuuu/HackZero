import re

from django.contrib.auth import get_user_model
from django.core import mail
from django.test import TestCase, override_settings
from django.urls import reverse


@override_settings(EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend")
class EmailSignInTests(TestCase):
    def setUp(self):
        User = get_user_model()
        self.user = User.objects.create_user(
            username="emailuser",
            email="emailuser@example.com",
            password="StrongPassword123!",
        )

    def test_valid_code_signs_user_in(self):
        res = self.client.post(
            reverse("email_sign_in:request"),
            {"email": "emailuser@example.com"},
        )
        self.assertRedirects(res, reverse("email_sign_in:verify"))
        self.assertEqual(len(mail.outbox), 1)
        match = re.search(r"(\d{6})", mail.outbox[0].body)
        self.assertIsNotNone(match)
        code = match.group(1)

        bad = self.client.post(reverse("email_sign_in:verify"), {"code": "000000"})
        self.assertEqual(bad.status_code, 200)
        self.assertContains(bad, "invalid or expired")

        ok = self.client.post(reverse("email_sign_in:verify"), {"code": code})
        self.assertRedirects(ok, reverse("dashboard"))

    def test_unknown_email_does_not_leak_existence(self):
        res = self.client.post(
            reverse("email_sign_in:request"),
            {"email": "missing@example.com"},
        )
        self.assertRedirects(res, reverse("email_sign_in:verify"))
        self.assertEqual(len(mail.outbox), 0)
