from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse


class AccountProfileTests(TestCase):
    def test_access_update_password_and_owned_deletion(self):
        user = get_user_model().objects.create_user(
            username="profile-owner", password="Fictional passphrase 1!"
        )
        profile = reverse("account_profile:information")
        self.assertRedirects(self.client.get(profile), f"/sign-in/?next={profile}")
        self.client.force_login(user)
        self.assertContains(self.client.get(profile), "Account settings")
        self.assertRedirects(
            self.client.post(
                profile, {"first_name": "Updated", "email": "profile@example.test"}
            ),
            profile,
        )
        user.refresh_from_db()
        self.assertEqual(user.first_name, "Updated")
        security = reverse("account_profile:security")
        self.assertRedirects(
            self.client.post(
                security,
                {
                    "old_password": "Fictional passphrase 1!",
                    "new_password1": "Fictional replacement 2!",
                    "new_password2": "Fictional replacement 2!",
                },
            ),
            security,
        )
        deletion = reverse("account_profile:delete")
        self.assertContains(
            self.client.post(deletion, {"password": "wrong", "confirm": "1"}),
            "The password was not accepted.",
        )
        self.assertRedirects(
            self.client.post(
                deletion, {"password": "Fictional replacement 2!", "confirm": "1"}
            ),
            reverse("home"),
        )
        self.assertFalse(get_user_model().objects.filter(pk=user.pk).exists())
