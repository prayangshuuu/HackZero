from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient

from tokens.models import ApiToken

User = get_user_model()


class BillingTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="billing-user", password="secret")
        self.other = User.objects.create_user(
            username="billing-other", password="secret"
        )
        self.token, _ = ApiToken.issue(self.user)
        self.other_token, _ = ApiToken.issue(self.other)
        self.api = APIClient()
        self.api.credentials(HTTP_AUTHORIZATION=f"Bearer {self.token}")

    def test_plans_subscription_and_owner_scoped_invoices(self):
        plans = self.api.get("/api/v1/billing/plans")
        self.assertEqual(plans.status_code, 200)
        self.assertEqual(len(plans.json()["plans"]), 3)

        sub = self.api.post(
            "/api/v1/billing/subscription", {"planId": "pro"}, format="json"
        )
        self.assertEqual(sub.status_code, 201)
        inv_id = sub.json()["invoice"]["id"]

        own = self.api.get(f"/api/v1/billing/invoices/{inv_id}")
        self.assertEqual(own.status_code, 200)

        other_api = APIClient()
        other_api.credentials(HTTP_AUTHORIZATION=f"Bearer {self.other_token}")
        foreign = other_api.get(f"/api/v1/billing/invoices/{inv_id}")
        self.assertEqual(foreign.status_code, 404)

    def test_web_page_renders(self):
        self.client.force_login(self.user)
        res = self.client.get("/dashboard/billing/")
        self.assertEqual(res.status_code, 200)
        self.assertContains(res, "Billing")
