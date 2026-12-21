from django.contrib.auth import get_user_model
from django.test import Client, TestCase
from django.urls import reverse


class RegistrationTests(TestCase):
    def test_registration_validates_password_and_creates_a_member(self):
        register = reverse("signup:register")
        fields = {
            "username": "new-member",
            "email": "member@example.test",
            "password1": "Fictional test password!",
            "password2": "nonmatching",
        }
        csrf_client = Client(enforce_csrf_checks=True)
        self.assertEqual(csrf_client.post(register, fields).status_code, 403)
        self.assertContains(self.client.post(register, fields), "didn’t match")
        fields["password2"] = fields["password1"]
        self.assertRedirects(self.client.post(register, fields), reverse("dashboard"))
        user = get_user_model().objects.get(username=fields["username"])
        self.assertFalse(user.is_staff)
        self.assertEqual(self.client.session["_auth_user_id"], str(user.pk))
