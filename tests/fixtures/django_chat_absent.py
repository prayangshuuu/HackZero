from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import Resolver404, resolve, reverse


class ChatAbsentTests(TestCase):
    def test_removed_chat_has_no_url_or_navigation(self):
        user = get_user_model().objects.create_user(username="isolated-member")
        self.client.force_login(user)
        self.assertNotContains(
            self.client.get(reverse("toolkit:index")), "Workspace chat"
        )
        self.assertEqual(self.client.get("/dashboard/tools/chat/").status_code, 404)
        with self.assertRaises(Resolver404):
            resolve("/dashboard/tools/chat/")
