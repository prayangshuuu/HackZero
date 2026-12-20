from datetime import timedelta

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.test import TestCase, override_settings
from django.utils import timezone

from .models import ApiToken, digest


class ApiTokenTests(TestCase):
    def setUp(self):
        cache.clear()

    def issue(self, body):
        return self.client.post(
            "/api/v1/auth/token", body, content_type="application/json"
        )

    def bearer(self, token):
        return {"HTTP_AUTHORIZATION": f"Bearer {token}"}

    def test_demo_token_identifies_a_new_user_and_can_be_revoked(self):
        response = self.issue({"intent": "demo"})
        self.assertEqual(response.status_code, 201)
        body = response.json()
        self.assertEqual(body["tokenType"], "Bearer")
        self.assertTrue(body["expiresAt"].endswith("Z"))
        self.assertEqual(body["user"]["role"], "user")
        self.assertFalse(ApiToken.objects.filter(key_hash=body["token"]).exists())
        self.assertTrue(
            ApiToken.objects.filter(key_hash=digest(body["token"])).exists()
        )

        me = self.client.get("/api/v1/me", **self.bearer(body["token"]))
        self.assertEqual(me.status_code, 200)
        self.assertEqual(me.json(), {"user": body["user"]})

        revoked = self.client.delete("/api/v1/auth/token", **self.bearer(body["token"]))
        self.assertEqual(revoked.status_code, 204)
        again = self.client.get("/api/v1/me", **self.bearer(body["token"]))
        self.assertEqual(again.status_code, 401)
        self.assertEqual(again.json()["error"]["code"], "unauthorized")
        self.assertIn("Bearer", again["WWW-Authenticate"])

    def test_each_demo_token_gets_its_own_account(self):
        first = self.issue({"intent": "demo"}).json()["user"]["id"]
        second = self.issue({"intent": "demo"}).json()["user"]["id"]
        self.assertNotEqual(first, second)

    def test_password_sign_in_reports_roles_and_rejects_bad_credentials(self):
        get_user_model().objects.create_user(
            username="staff", password="correct horse battery", is_staff=True
        )
        accepted = self.issue(
            {
                "intent": "password",
                "login": "staff",
                "password": "correct horse battery",
            }
        )
        self.assertEqual(accepted.status_code, 201)
        self.assertEqual(accepted.json()["user"]["role"], "admin")
        denied = self.issue(
            {"intent": "password", "login": "staff", "password": "wrong"}
        )
        self.assertEqual(denied.status_code, 401)
        self.assertEqual(denied.json()["error"]["code"], "invalid_credentials")

    def test_invalid_requests_are_rejected(self):
        for body in ({}, {"intent": "operator", "token": "x"}, {"intent": "password"}):
            response = self.issue(body)
            self.assertEqual(response.status_code, 400, body)
            self.assertEqual(response.json()["error"]["code"], "invalid_request")
        malformed = self.client.post(
            "/api/v1/auth/token", "{", content_type="application/json"
        )
        self.assertEqual(malformed.status_code, 400)

    @override_settings(HACKZERO_DEMO=False)
    def test_demo_tokens_follow_the_demo_setting(self):
        response = self.issue({"intent": "demo"})
        self.assertEqual(response.status_code, 403)
        self.assertEqual(response.json()["error"]["code"], "demo_disabled")

    def test_missing_invalid_and_expired_tokens_are_unauthorized(self):
        self.assertEqual(self.client.get("/api/v1/me").status_code, 401)
        self.assertEqual(
            self.client.get("/api/v1/me", **self.bearer("nope")).status_code, 401
        )
        self.assertEqual(self.client.delete("/api/v1/auth/token").status_code, 401)
        raw = self.issue({"intent": "demo"}).json()["token"]
        ApiToken.objects.update(expires_at=timezone.now() - timedelta(seconds=1))
        self.assertEqual(
            self.client.get("/api/v1/me", **self.bearer(raw)).status_code, 401
        )

    def test_token_requests_are_rate_limited(self):
        statuses = [self.issue({"intent": "demo"}).status_code for _ in range(11)]
        self.assertEqual(statuses[-1], 429)
        response = self.issue({"intent": "demo"})
        self.assertEqual(response.json()["error"]["code"], "rate_limited")

    def test_api_ignores_browser_sessions(self):
        self.client.post("/demo/")
        self.assertEqual(self.client.get("/api/v1/me").status_code, 401)
