from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse

from .models import Article


class HelpPortalTests(TestCase):
    def test_staff_can_manage_articles_and_only_published_content_is_public(self):
        users = get_user_model().objects
        demo = users.create_user("help-demo", is_staff=True)
        staff = users.create_user("help-staff", password="test-password", is_staff=True)
        create = reverse("help_portal:new")
        manage = reverse("help_portal:manage")
        fields = {
            "title": "Reset your password",
            "slug": "reset-password",
            "body": "<script>example()</script>",
        }
        self.client.force_login(demo)
        self.assertEqual(self.client.post(create, fields).status_code, 403)
        self.client.force_login(staff)
        self.assertRedirects(self.client.post(create, fields), manage)
        article = Article.objects.get()
        edit = reverse("help_portal:edit", args=[article.pk])
        delete = reverse("help_portal:delete", args=[article.pk])
        public = reverse("help_portal:article", args=[article.slug])
        browse = reverse("help_portal:browse")
        self.assertContains(self.client.get(manage), "Draft")
        self.assertEqual(self.client.get(public).status_code, 404)
        self.assertRedirects(
            self.client.post(edit, fields | {"published": True}), manage
        )
        self.client.logout()
        self.assertContains(self.client.get(browse, {"q": "reset"}), article.title)
        self.assertNotContains(
            self.client.get(browse, {"q": "elsewhere"}), article.title
        )
        self.assertContains(self.client.get(public), "&lt;script&gt;")
        self.client.force_login(staff)
        self.assertEqual(self.client.get(delete).status_code, 405)
        self.assertRedirects(self.client.post(delete), manage)
        self.assertEqual(self.client.get(public).status_code, 404)
