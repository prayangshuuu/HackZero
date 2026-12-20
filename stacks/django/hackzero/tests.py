from django.test import SimpleTestCase


class SmokeTests(SimpleTestCase):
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
