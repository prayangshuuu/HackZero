from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse


class UserManagementTests(TestCase):
    def test_only_real_staff_can_manage_accounts(self):
        users = get_user_model().objects
        member = users.create_user(username="member")
        demo_staff = users.create_user(username="demo-staff", is_staff=True)
        staff = users.create_user(
            username="staff", is_staff=True, password="Fictional password 1!"
        )
        url = reverse("user_management:index")
        for actor in (member, demo_staff):
            self.client.force_login(actor)
            self.assertEqual(self.client.get(url).status_code, 403)

        self.client.force_login(staff)
        self.assertContains(self.client.get(url), "Add user")
        data = {
            "username": "invite",
            "email": "invite@example.test",
            "role": "member",
            "password": "Fictional invited passphrase 2!",
            "password_confirmation": "Fictional invited passphrase 2!",
            "is_active": "1",
        }
        self.client.post(reverse("user_management:create"), data)
        account = users.get(username="invite")
        show = reverse("user_management:show", args=[account.pk])
        self.assertContains(self.client.get(show), "invite@example.test")
        edit = reverse("user_management:edit", args=[account.pk])
        self.assertRedirects(
            self.client.post(
                edit,
                {
                    "username": "invite",
                    "email": "updated@example.test",
                    "role": "staff",
                    "is_active": "1",
                },
            ),
            show,
        )
        account.refresh_from_db()
        self.assertTrue(account.is_staff)
        self.assertEqual(account.email, "updated@example.test")
        self.assertTrue(account.check_password(data["password"]))
        self.assertEqual(
            self.client.get(
                reverse("user_management:edit", args=[staff.pk])
            ).status_code,
            403,
        )

        self.assertRedirects(
            self.client.post(
                reverse("user_management:destroy", args=[account.pk]), {"confirm": "1"}
            ),
            url,
        )
        self.assertFalse(users.filter(pk=account.pk).exists())
