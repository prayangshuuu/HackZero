from django.contrib.auth import get_user_model
from django.test import Client, TestCase
from django.urls import reverse

from .models import ReferralAttribution, ReferralLink


class ReferralTests(TestCase):
    def test_owner_manages_links_and_only_active_links_attribute_signups(self):
        users = get_user_model().objects
        owner = users.create_user("owner", password="test-owner-password")
        other = users.create_user("other", password="test-other-password")
        self.client.force_login(owner)
        listing = reverse("referrals:index")
        self.assertEqual(
            self.client.post(listing, {"label": "Friends"}).status_code, 302
        )
        link = ReferralLink.objects.get(owner=owner)
        edit = reverse("referrals:edit", args=[link.pk])
        revoke = reverse("referrals:revoke", args=[link.pk])
        registration = reverse("signup:register") + "?ref=" + link.code
        self.assertContains(self.client.get(edit), registration)
        self.client.force_login(other)
        self.assertEqual(self.client.post(edit, {"label": "Other"}).status_code, 404)
        self.assertEqual(self.client.post(revoke).status_code, 404)
        self.client.force_login(owner)
        self.assertRedirects(self.client.post(edit, {"label": "Renamed"}), edit)
        self.assertContains(self.client.get(listing), "Renamed")
        fields = {
            "username": "joined",
            "email": "joined@example.test",
            "password1": "Fictional signup password!",
            "password2": "Fictional signup password!",
        }
        self.assertEqual(Client().post(registration, fields).status_code, 302)
        self.assertContains(self.client.get(listing), "1 sign-up")
        self.assertRedirects(self.client.post(revoke), listing)
        self.assertEqual(
            Client()
            .post(registration, fields | {"username": "joined-later"})
            .status_code,
            302,
        )
        self.assertEqual(ReferralAttribution.objects.count(), 1)
        self.assertEqual(self.client.get(edit).status_code, 404)
