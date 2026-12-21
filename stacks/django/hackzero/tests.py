from django.test import SimpleTestCase, TestCase


class SmokeTests(TestCase):
    def test_landing(self):
        self.assertContains(self.client.get("/"), "HackZero")
        self.assertContains(self.client.get("/"), "Django / Python edition")

    def test_health(self):
        response = self.client.get("/health")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"status": "ok"})

    def test_unknown_route(self):
        self.assertEqual(self.client.get("/unknown").status_code, 404)

    def test_health_rejects_post(self):
        self.assertEqual(self.client.post("/health").status_code, 405)


class ApiBaseTests(SimpleTestCase):
    def test_api_health(self):
        response = self.client.get("/api/v1/health")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"status": "ok"})

    def test_api_health_ignores_bearer_tokens(self):
        response = self.client.get("/api/v1/health", HTTP_AUTHORIZATION="Bearer bogus")
        self.assertEqual(response.status_code, 200)

    def test_unknown_api_routes_return_json_errors(self):
        response = self.client.get("/api/v1/unknown")
        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.json()["error"]["code"], "not_found")

    def test_api_methods_are_enforced(self):
        response = self.client.post("/api/v1/health")
        self.assertEqual(response.status_code, 405)
        self.assertEqual(response.json()["error"]["code"], "method_not_allowed")
