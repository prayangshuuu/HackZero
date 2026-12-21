import secrets
import uuid
from datetime import timedelta

from django.conf import settings
from django.contrib.auth import get_user_model, login
from django.contrib.auth.hashers import check_password, make_password
from django.core.mail import send_mail
from django.db.models import F
from django.shortcuts import redirect, render
from django.utils import timezone
from django.views.decorators.http import require_http_methods

from .models import EmailSignInCode


@require_http_methods(["GET", "POST"])
def request_code(request):
    status = None
    if request.method == "POST":
        email = (request.POST.get("email") or "").strip().lower()
        if not email or "@" not in email or len(email) > 254:
            status = "Enter a valid email address."
        else:
            challenge = str(uuid.uuid4())
            request.session["email_sign_in_challenge"] = challenge
            request.session["email_sign_in_email"] = email
            User = get_user_model()
            user = (
                User.objects.filter(email__iexact=email, is_active=True)
                .exclude(username__startswith="demo-")
                .first()
            )
            if user is not None:
                code = f"{secrets.randbelow(1_000_000):06d}"
                EmailSignInCode.objects.update_or_create(
                    user=user,
                    defaults={
                        "challenge": challenge,
                        "code_hash": make_password(f"{challenge}{code}"),
                        "expires_at": timezone.now() + timedelta(minutes=10),
                        "attempts": 0,
                    },
                )
                try:
                    send_mail(
                        "Your HackZero sign-in code",
                        f"Your one-time sign-in code is: {code}\n\nThis code expires in 10 minutes.",
                        getattr(
                            settings, "DEFAULT_FROM_EMAIL", "noreply@hackzero.local"
                        ),
                        [user.email],
                        fail_silently=False,
                    )
                except Exception:
                    EmailSignInCode.objects.filter(challenge=challenge).delete()
            return redirect("email_sign_in:verify")
    return render(request, "email_sign_in/request.html", {"status": status})


@require_http_methods(["GET", "POST"])
def verify_code(request):
    challenge = request.session.get("email_sign_in_challenge")
    email = request.session.get("email_sign_in_email", "")
    if not challenge:
        return redirect("email_sign_in:request")
    error = None
    if request.method == "POST":
        code = (request.POST.get("code") or "").strip()
        if len(code) != 6 or not code.isdigit():
            error = "Enter the 6-digit code sent to your email."
        else:
            now = timezone.now()
            updated = EmailSignInCode.objects.filter(
                challenge=challenge, expires_at__gt=now, attempts__lt=5
            ).update(attempts=F("attempts") + 1)
            if updated == 1:
                record = (
                    EmailSignInCode.objects.select_related("user")
                    .filter(challenge=challenge, expires_at__gt=now)
                    .first()
                )
                if (
                    record is not None
                    and record.user.email.lower() == email
                    and record.user.is_active
                    and check_password(f"{challenge}{code}", record.code_hash)
                ):
                    user = record.user
                    record.delete()
                    request.session.pop("email_sign_in_challenge", None)
                    request.session.pop("email_sign_in_email", None)
                    login(
                        request,
                        user,
                        backend="django.contrib.auth.backends.ModelBackend",
                    )
                    return redirect("dashboard")
            error = "That code is invalid or expired."
    return render(
        request,
        "email_sign_in/verify.html",
        {"email": email, "error": error},
    )
