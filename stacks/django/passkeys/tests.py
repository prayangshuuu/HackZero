from django.contrib.auth import get_user_model
from django.test import Client, TestCase
from django.urls import reverse

from .models import PasskeyChallenge, PasskeyCredential


class PasskeyTests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(
            username="pkuser",
            email="pk@example.test",
            password="Fictional browser password!",
        )

    def test_registration_challenge_is_single_use_and_bound_to_the_account(self):
        self.client.force_login(self.user)
        response = self.client.post(
            reverse("passkeys:register_options"), HTTP_HOST="localhost"
        )
        self.assertEqual(response.status_code, 200)
        payload = response.json()
        self.assertEqual(payload["authenticatorSelection"]["residentKey"], "required")
        self.assertEqual(
            payload["authenticatorSelection"]["userVerification"], "required"
        )
        challenge = payload["challenge"]
        self.assertTrue(
            PasskeyChallenge.objects.filter(
                challenge=challenge, owner=str(self.user.pk)
            ).exists()
        )
        complete = reverse("passkeys:register_complete")
        self.assertEqual(
            self.client.post(
                complete, {}, content_type="application/json", HTTP_HOST="localhost"
            ).status_code,
            400,
        )
        self.assertFalse(PasskeyChallenge.objects.filter(challenge=challenge).exists())
        self.assertEqual(
            self.client.post(
                complete, {}, content_type="application/json", HTTP_HOST="localhost"
            ).status_code,
            400,
        )
        self.assertFalse(PasskeyCredential.objects.exists())

    def test_owner_can_rename_and_remove_a_passkey(self):
        other = get_user_model().objects.create_user(
            "other", password="fictional-other-password"
        )
        key = PasskeyCredential.objects.create(
            user=self.user, name="Laptop", credential_id="fixture"
        )
        rename = reverse("passkeys:rename", args=[key.pk])
        destroy = reverse("passkeys:delete", args=[key.pk])
        self.client.force_login(other)
        self.assertEqual(self.client.post(rename, {"name": "Other"}).status_code, 404)
        self.assertEqual(self.client.post(destroy).status_code, 404)
        self.client.force_login(self.user)
        self.assertRedirects(
            self.client.post(rename, {"name": "New name"}), reverse("passkeys:index")
        )
        key.refresh_from_db()
        self.assertEqual(key.name, "New name")
        self.assertRedirects(self.client.post(destroy), reverse("passkeys:index"))
        self.assertFalse(PasskeyCredential.objects.filter(pk=key.pk).exists())

    def test_sign_in_uses_a_post_with_csrf(self):
        options = reverse("passkeys:signin_options")
        self.assertEqual(self.client.get(options).status_code, 405)
        self.assertEqual(
            Client(enforce_csrf_checks=True).post(options).status_code, 403
        )
