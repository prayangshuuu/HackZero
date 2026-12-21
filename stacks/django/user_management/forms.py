from django import forms
from django.contrib.auth import get_user_model, password_validation
from django.core.exceptions import ValidationError

User = get_user_model()


class ManagedUserForm(forms.ModelForm):
    role = forms.ChoiceField(choices=(("member", "Member"), ("staff", "Staff")))
    password = forms.CharField(
        required=False, max_length=128, strip=False, widget=forms.PasswordInput
    )
    password_confirmation = forms.CharField(
        required=False, max_length=128, strip=False, widget=forms.PasswordInput
    )

    class Meta:
        model = User
        fields = ("username", "first_name", "last_name", "email", "is_active")

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields["role"].initial = "staff" if self.instance.is_staff else "member"
        self.fields["is_active"].label = "Active account"

    def clean(self):
        data = super().clean()
        password = data.get("password")
        if password != data.get("password_confirmation"):
            self.add_error("password_confirmation", "Passwords do not match.")
        if not password:
            if not self.instance.pk:
                self.add_error("password", "Set a password for this account.")
        else:
            try:
                password_validation.validate_password(password, self.instance)
            except ValidationError as error:
                self.add_error("password", error)
        return data

    def save(self, commit=True):
        user = super().save(commit=False)
        user.is_staff = self.cleaned_data["role"] == "staff"
        if password := self.cleaned_data.get("password"):
            user.set_password(password)
        if commit:
            user.save()
        return user
