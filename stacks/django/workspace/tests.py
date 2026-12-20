from unittest.mock import patch
from uuid import uuid4

from django.contrib.auth import get_user_model
from django.core import mail
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import Client, TestCase
from django.urls import reverse

from .limits import MAX_FILE_BYTES
from .models import Notification, Project, StoredFile


class WorkspaceTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        users = get_user_model().objects
        cls.owner = users.create_user(username="workspace-owner")
        cls.other = users.create_user(username="second-member")
        cls.staff = users.create_user(username="staff-member", is_staff=True)

    def setUp(self):
        self.client.force_login(self.owner)

    @staticmethod
    def url(name, *args):
        return reverse(f"workspace:{name}", args=args)

    def test_workspace_anonymous_access(self):
        self.client.logout()
        self.assertRedirects(
            self.client.get(self.url("index")),
            f"/sign-in/?next={self.url('index')}",
        )

    def test_project_crud_validation_and_owner_isolation(self):
        self.assertContains(
            self.client.post(self.url("create-project"), {"title": " "}),
            "This field is required",
            status_code=400,
        )
        self.assertRedirects(
            self.client.post(
                self.url("create-project"),
                {"title": "Demo plan", "notes": "Build a prototype"},
            ),
            self.url("index"),
        )
        project = Project.objects.get(title="Demo plan", owner=self.owner)
        self.assertContains(self.client.get(self.url("index")), "Demo plan")
        path = self.url("edit-project", project.pk)
        delete = self.url("delete-project", project.pk)

        stranger = Client()
        stranger.force_login(self.other)
        self.assertNotContains(stranger.get(self.url("index")), "Demo plan")
        self.assertEqual(stranger.get(path).status_code, 404)
        self.assertEqual(
            stranger.post(path, {"title": "Unwanted edit"}).status_code, 404
        )
        self.assertEqual(stranger.post(delete).status_code, 404)

        self.assertContains(self.client.get(path), "Demo plan")
        self.assertRedirects(
            self.client.post(path, {"title": "Updated plan", "notes": ""}),
            self.url("index"),
        )
        project.refresh_from_db()
        self.assertEqual(project.title, "Updated plan")
        self.assertEqual(self.client.get(delete).status_code, 405)
        self.assertRedirects(self.client.post(delete), self.url("index"))
        self.assertFalse(Project.objects.filter(pk=project.pk).exists())

    def test_upload_download_and_delete_are_private(self):
        file = SimpleUploadedFile("demo.txt", b"fictional content", "text/plain")
        self.assertRedirects(
            self.client.post(self.url("upload"), {"file": file}), self.url("index")
        )
        stored = StoredFile.objects.get(owner=self.owner)
        path = self.url("download", stored.pk)
        delete = self.url("delete-file", stored.pk)
        notice = Notification.objects.get(owner=self.owner)
        self.assertEqual(notice.kind, Notification.Kind.FILE)

        stranger = Client()
        stranger.force_login(self.other)
        self.assertNotContains(stranger.get(self.url("index")), "demo.txt")
        self.assertEqual(stranger.get(path).status_code, 404)
        self.assertEqual(stranger.post(delete).status_code, 404)

        response = self.client.get(path)
        self.assertEqual(response["Content-Type"], "application/octet-stream")
        self.assertEqual(
            response["Content-Disposition"], 'attachment; filename="demo.txt"'
        )
        self.assertIn("no-store", response["Cache-Control"])
        self.assertEqual(b"".join(response.streaming_content), b"fictional content")
        response.close()
        self.assertRedirects(self.client.post(delete), self.url("index"))
        self.assertEqual(self.client.get(path).status_code, 404)

    def test_upload_size_limits_and_csrf(self):
        oversized = SimpleUploadedFile("large.bin", b"a" * (MAX_FILE_BYTES + 1))
        rejected = self.client.post(self.url("upload"), {"file": oversized})
        self.assertContains(rejected, "up to 256 KiB", status_code=400)
        larger = SimpleUploadedFile("larger.bin", b"a" * (MAX_FILE_BYTES + 8192))
        self.assertEqual(
            self.client.post(self.url("upload"), {"file": larger}).status_code, 413
        )
        csrf_client = Client(enforce_csrf_checks=True)
        csrf_client.force_login(self.owner)
        self.assertEqual(
            csrf_client.post(
                self.url("create-project"), {"title": "Rejected"}
            ).status_code,
            403,
        )
        self.assertEqual(
            csrf_client.post(
                self.url("upload"), {"file": SimpleUploadedFile("demo.txt", b"blocked")}
            ).status_code,
            403,
        )
        self.assertFalse(StoredFile.objects.exists())
        self.assertFalse(Project.objects.exists())

    def test_email_preview_and_mark_read_are_owner_scoped(self):
        Notification.objects.create(
            owner=self.other, kind=Notification.Kind.PREVIEW, text="Another inbox"
        )
        self.assertRedirects(
            self.client.post(
                self.url("email"), {"intent": "preview", "message": "Fictional preview"}
            ),
            self.url("index"),
        )
        workspace = self.client.get(self.url("index"))
        self.assertContains(workspace, "Fictional preview")
        self.assertNotContains(workspace, "Another inbox")
        self.assertEqual(
            self.client.post(
                self.url("email"), {"intent": "deliver", "message": "Denied"}
            ).status_code,
            403,
        )
        self.assertRedirects(self.client.post(self.url("mark-read")), self.url("index"))
        self.assertTrue(Notification.objects.get(owner=self.owner).read)
        self.assertFalse(Notification.objects.get(owner=self.other).read)

    def test_staff_delivery_uses_fixed_recipient(self):
        self.client.force_login(self.staff)
        config = {
            "host": "smtp.example.test",
            "username": "smtp-demo",
            "password": uuid4().hex,
            "sender": "sender@example.test",
            "recipient": "operator@example.test",
        }
        with (
            patch("workspace.views.delivery_config", return_value=config),
            patch(
                "workspace.mail.get_connection",
                return_value=mail.get_connection(
                    "django.core.mail.backends.locmem.EmailBackend"
                ),
            ) as backend,
        ):
            result = self.client.post(
                self.url("email"),
                {
                    "intent": "deliver",
                    "message": "Mock delivery",
                    "to": "ignored@example.test",
                },
            )
        self.assertRedirects(result, self.url("index"))
        self.assertEqual(mail.outbox[0].to, [config["recipient"]])
        self.assertTrue(backend.call_args.kwargs["use_ssl"])
        self.assertEqual(
            Notification.objects.get(owner=self.staff).text, "Accepted by SMTP"
        )
