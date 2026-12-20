from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse

from workspace.models import Project

from .models import Task


class ToolkitTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.owner = get_user_model().objects.create_user(username="toolkit-member")
        cls.stranger = get_user_model().objects.create_user(username="other-member")

    def setUp(self):
        self.client.force_login(self.owner)

    def test_private_metrics(self):
        Project.objects.create(owner=self.owner, title="One project")
        Project.objects.create(owner=self.stranger, title="Another workspace")
        Task.objects.create(owner=self.owner, title="Write tests")
        Task.objects.create(owner=self.owner, title="Done", done=True)
        response = self.client.get(reverse("toolkit:index"))
        self.assertEqual(response.context["metrics"]["Projects"], 1)
        self.assertEqual(response.context["metrics"]["Open tasks"], 1)

    def test_task_mutations_are_owner_scoped(self):
        url = reverse("toolkit:tasks")
        self.assertEqual(self.client.post(url, {"title": " "}).status_code, 400)
        self.assertRedirects(self.client.post(url, {"title": "Owner task"}), url)
        task = Task.objects.get(owner=self.owner)
        action = reverse("toolkit:task-action", args=[task.pk])
        self.client.force_login(self.stranger)
        self.assertNotContains(self.client.get(url), "Owner task")
        self.assertEqual(
            self.client.post(action, {"intent": "delete"}).status_code, 404
        )
        self.client.force_login(self.owner)
        self.assertEqual(self.client.get(action).status_code, 405)
        for intent, done in [("complete", True), ("reopen", False)]:
            self.assertRedirects(self.client.post(action, {"intent": intent}), url)
            task.refresh_from_db()
            self.assertEqual(task.done, done)
        self.assertRedirects(self.client.post(action, {"intent": "delete"}), url)
        self.assertFalse(Task.objects.filter(pk=task.pk).exists())

    def test_text_tools_format_safe_bounded_input(self):
        url = reverse("toolkit:text")
        self.client.logout()
        self.assertEqual(self.client.get(url).status_code, 302)
        self.client.force_login(self.owner)
        response = self.client.post(url, {"text": '{"name": "<demo>"}'})
        self.assertEqual(response.context["result"]["words"], 2)
        self.assertContains(response, "&lt;demo&gt;")
        self.assertEqual(self.client.post(url, {"text": "x" * 12001}).status_code, 400)
