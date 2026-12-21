import json
from datetime import timedelta
from urllib.parse import urlsplit

from django.contrib.auth import login
from django.contrib.auth.decorators import login_required
from django.db import IntegrityError
from django.http import HttpResponseForbidden, JsonResponse
from django.shortcuts import get_object_or_404, redirect, render
from django.utils import timezone
from django.views.decorators.http import require_GET, require_POST
from webauthn import (
    base64url_to_bytes,
    generate_authentication_options,
    generate_registration_options,
    options_to_json,
    verify_authentication_response,
    verify_registration_response,
)
from webauthn.helpers import bytes_to_base64url
from webauthn.helpers.exceptions import WebAuthnException
from webauthn.helpers.structs import (
    AuthenticatorSelectionCriteria,
    PublicKeyCredentialDescriptor,
    ResidentKeyRequirement,
    UserVerificationRequirement,
)

from .models import PasskeyChallenge, PasskeyCredential


def _origin(request):
    return urlsplit(request.build_absolute_uri("/"))


def _store(request, purpose, options, user_id=""):
    challenge = bytes_to_base64url(options.challenge)
    now = timezone.now()
    PasskeyChallenge.objects.filter(expires_at__lte=now).delete()
    PasskeyChallenge.objects.create(
        challenge=challenge,
        purpose=purpose,
        owner=user_id,
        expires_at=now + timedelta(minutes=5),
    )
    request.session[f"passkey_{purpose}"] = challenge
    return JsonResponse(
        json.loads(options_to_json(options)), headers={"Cache-Control": "no-store"}
    )


def _consume(request, purpose, user_id=""):
    challenge = request.session.pop(f"passkey_{purpose}", "")
    count, _ = PasskeyChallenge.objects.filter(
        challenge=challenge,
        purpose=purpose,
        owner=user_id,
        expires_at__gt=timezone.now(),
    ).delete()
    return base64url_to_bytes(challenge) if count == 1 else None


@login_required
@require_GET
def index(request):
    if not request.user.has_usable_password():
        return HttpResponseForbidden("Demo accounts cannot manage passkeys.")
    return render(
        request,
        "passkeys/index.html",
        {"passkeys": PasskeyCredential.objects.filter(user=request.user)},
    )


@login_required
@require_POST
def register_options(request):
    if not request.user.has_usable_password():
        return JsonResponse(
            {"error": "Sign in to a registered account first."}, status=403
        )
    user = request.user
    existing = PasskeyCredential.objects.filter(user=user, public_key__isnull=False)
    options = generate_registration_options(
        rp_id=_origin(request).hostname,
        rp_name="HackZero",
        user_id=str(user.pk).encode(),
        user_name=user.email or user.get_username(),
        exclude_credentials=[
            PublicKeyCredentialDescriptor(id=base64url_to_bytes(key.credential_id))
            for key in existing
        ],
        authenticator_selection=AuthenticatorSelectionCriteria(
            resident_key=ResidentKeyRequirement.REQUIRED,
            user_verification=UserVerificationRequirement.REQUIRED,
        ),
    )
    return _store(request, "enroll", options, str(user.pk))


@login_required
@require_POST
def register_complete(request):
    if not request.user.has_usable_password():
        return HttpResponseForbidden("Sign in to a registered account first.")
    challenge = _consume(request, "enroll", str(request.user.pk))
    if not challenge:
        return JsonResponse({"error": "Start passkey registration first."}, status=400)
    try:
        payload = json.loads(request.body)
        origin = _origin(request)
        verified = verify_registration_response(
            credential=payload["credential"],
            expected_challenge=challenge,
            expected_rp_id=origin.hostname,
            expected_origin=f"{origin.scheme}://{origin.netloc}",
            require_user_verification=True,
        )
        PasskeyCredential.objects.create(
            user=request.user,
            name=str(payload.get("name") or "Passkey").strip()[:80] or "Passkey",
            credential_id=bytes_to_base64url(verified.credential_id),
            public_key=verified.credential_public_key,
            sign_count=verified.sign_count,
        )
    except (WebAuthnException, IntegrityError, KeyError, TypeError, ValueError):
        return JsonResponse({"error": "Could not register that passkey."}, status=400)
    return JsonResponse({"status": "ok"}, status=201)


@login_required
@require_POST
def rename_passkey(request, pk):
    cred = get_object_or_404(PasskeyCredential, pk=pk, user=request.user)
    name = (request.POST.get("name") or "").strip()[:80]
    if name:
        cred.name = name
        cred.save(update_fields=["name"])
    return redirect("passkeys:index")


@login_required
@require_POST
def delete_passkey(request, pk):
    get_object_or_404(PasskeyCredential, pk=pk, user=request.user).delete()
    return redirect("passkeys:index")


@require_POST
def signin_options(request):
    return _store(
        request,
        "authenticate",
        generate_authentication_options(
            rp_id=_origin(request).hostname,
            user_verification=UserVerificationRequirement.REQUIRED,
        ),
    )


@require_POST
def signin_complete(request):
    challenge = _consume(request, "authenticate")
    if not challenge:
        return JsonResponse({"error": "Start passkey sign-in first."}, status=400)
    try:
        payload = json.loads(request.body)
        cred = PasskeyCredential.objects.select_related("user").get(
            credential_id=payload["id"], public_key__isnull=False, user__is_active=True
        )
        if not cred.user.has_usable_password():
            return JsonResponse({"error": "Invalid passkey."}, status=401)
        origin = _origin(request)
        verified = verify_authentication_response(
            credential=payload,
            expected_challenge=challenge,
            expected_rp_id=origin.hostname,
            expected_origin=f"{origin.scheme}://{origin.netloc}",
            credential_public_key=bytes(cred.public_key),
            credential_current_sign_count=cred.sign_count,
            require_user_verification=True,
        )
        changed = PasskeyCredential.objects.filter(
            pk=cred.pk, sign_count=cred.sign_count
        ).update(sign_count=verified.new_sign_count)
        if not changed:
            return JsonResponse({"error": "Invalid passkey."}, status=401)
    except (
        WebAuthnException,
        PasskeyCredential.DoesNotExist,
        KeyError,
        TypeError,
        ValueError,
    ):
        return JsonResponse({"error": "Invalid passkey."}, status=401)
    login(request, cred.user, backend="django.contrib.auth.backends.ModelBackend")
    return JsonResponse({"redirect": "/dashboard/"})
