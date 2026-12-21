from django import forms
from django.contrib.auth import get_user_model

User = get_user_model()


class AccountInformationForm(forms.ModelForm):
    class Meta:
        model = User
        fields = ("first_name", "last_name", "email")


class DeleteAccountForm(forms.Form):
    password = forms.CharField(max_length=128, strip=False, widget=forms.PasswordInput)
    confirm = forms.BooleanField(label="Confirm permanent account deletion")

    def __init__(self, user, *args, **kwargs):
        self.user = user
        super().__init__(*args, **kwargs)

    def clean_password(self):
        password = self.cleaned_data["password"]
        if not self.user.check_password(password):
            raise forms.ValidationError("The password was not accepted.")
        return password
