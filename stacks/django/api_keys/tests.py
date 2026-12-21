from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse

from tokens.models import ApiToken


class ApiKeyTests(TestCase):
    def test_owner_can_issue_use_rename_and_revoke_a_key(self):
        users = get_user_model().objects
        owner = users.create_user("key-owner", password="fictional-password")
        other = users.create_user("other", password="different-test-password")
        self.client.force_login(owner)
        index = reverse("api_keys:index")
        fields = {"label": "Integration", "password": "bad"}
        self.assertContains(
            self.client.post(index, fields), "Enter your current password"
        )
        response = self.client.post(index, fields | {"password": "fictional-password"})
        raw = response.context["issued_key"]
        self.assertContains(response, raw)
        self.assertIn("no-store", response.headers["Cache-Control"])
        key = ApiToken.objects.get(user=owner)
        self.assertNotEqual(key.key_hash, raw)
        self.assertNotContains(self.client.get(index), raw)
        headers = {"HTTP_AUTHORIZATION": f"Bearer {raw}"}
        self.assertEqual(self.client.get("/api/v1/me", **headers).status_code, 200)
        edit = reverse("api_keys:edit", args=[key.pk])
        revoke = reverse("api_keys:revoke", args=[key.pk])
        self.client.force_login(other)
        self.assertEqual(self.client.post(edit, {"label": "Changed"}).status_code, 404)
        self.assertEqual(self.client.post(revoke).status_code, 404)
        self.client.force_login(owner)
        self.assertRedirects(self.client.post(edit, {"label": "Renamed"}), index)
        key.refresh_from_db()
        self.assertEqual(key.label, "Renamed")
        self.assertEqual(self.client.get(revoke).status_code, 405)
        self.assertRedirects(self.client.post(revoke), index)
        self.assertEqual(self.client.get("/api/v1/me", **headers).status_code, 401)
