import json
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.test import TestCase
from django.urls import reverse


class ChatTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.member = get_user_model().objects.create_user(username="chat-member")
        cls.staff = get_user_model().objects.create_user(
            username="chat-staff", is_staff=True
        )

    def test_demo_and_provider_role_guard(self):
        url = reverse("toolkit:chat")
        self.assertEqual(self.client.get(url).status_code, 302)
        self.client.force_login(self.member)
        local = self.client.post(url, {"message": "How do I test?", "mode": "local"})
        self.assertContains(local, "Test the main workflow")
        self.assertEqual(
            self.client.post(url, {"message": "x", "mode": "provider"}).status_code, 403
        )

    @patch("toolkit.chat.HTTPSConnection")
    @patch(
        "toolkit.chat.provider_config",
        return_value=("fictional-test-key", "fixture-model"),
    )
    def test_provider_body_and_throttle(self, config, connection_mock):
        cache.delete(f"toolkit-chat:{self.staff.pk}")
        self.addCleanup(cache.delete, f"toolkit-chat:{self.staff.pk}")
        connection = connection_mock.return_value
        response = connection.getresponse.return_value
        response.status = 200
        response.read.return_value = json.dumps(
            {
                "output": [
                    {
                        "type": "message",
                        "content": [{"type": "output_text", "text": "Mocked reply"}],
                    }
                ]
            }
        ).encode()
        self.client.force_login(self.staff)
        url = reverse("toolkit:chat")
        data = {"message": "Build a demo", "mode": "provider"}
        self.assertContains(self.client.post(url, data), "Mocked reply")
        method, path, body, headers = connection.request.call_args.args
        self.assertEqual((method, path), ("POST", "/v1/responses"))
        self.assertEqual(json.loads(body)["input"], data["message"])
        self.assertFalse(json.loads(body)["store"])
        self.assertEqual(headers["Authorization"], "Bearer fictional-test-key")
        self.assertEqual(self.client.post(url, data).status_code, 429)
        connection.request.assert_called_once()
