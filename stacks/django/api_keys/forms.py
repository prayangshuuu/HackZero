from django import forms


class KeyLabel(forms.Form):
    label = forms.CharField(max_length=120)


class IssueKey(KeyLabel):
    password = forms.CharField(widget=forms.PasswordInput, strip=False, max_length=128)

    def __init__(self, user, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.user = user

    def clean_password(self):
        password = self.cleaned_data["password"]
        if not self.user.check_password(password):
            raise forms.ValidationError("Enter your current password.")
        return password
