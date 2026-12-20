from uuid import uuid4

from django.conf import settings
from django.contrib.auth import authenticate, get_user_model
from rest_framework import serializers, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import SimpleRateThrottle
from rest_framework.views import APIView

from hackzero.api import ApiError

from .models import ApiToken


def user_payload(user):
    return {
        "id": str(user.pk),
        "name": user.get_full_name() or user.get_username(),
        "role": "admin" if user.is_staff else "user",
    }


class TokenThrottle(SimpleRateThrottle):
    scope = "api-token"

    def get_rate(self):
        return settings.HACKZERO_API_TOKEN_RATE

    def get_cache_key(self, request, view):
        return self.cache_format % {
            "scope": self.scope,
            "ident": self.get_ident(request),
        }


class TokenRequest(serializers.Serializer):
    intent = serializers.ChoiceField(["demo", "password"])
    login = serializers.CharField(max_length=254, required=False)
    password = serializers.CharField(
        max_length=128, required=False, trim_whitespace=False
    )

    def validate(self, data):
        if data["intent"] == "password" and not (
            data.get("login") and data.get("password")
        ):
            raise serializers.ValidationError("Enter a login and a password.")
        return data


class TokenView(APIView):
    def get_authenticators(self):
        return [] if self.request.method == "POST" else super().get_authenticators()

    def get_permissions(self):
        return [AllowAny()] if self.request.method == "POST" else [IsAuthenticated()]

    def get_throttles(self):
        return [TokenThrottle()] if self.request.method == "POST" else []

    def post(self, request):
        form = TokenRequest(data=request.data)
        form.is_valid(raise_exception=True)
        if form.validated_data["intent"] == "demo":
            if not settings.HACKZERO_DEMO:
                raise ApiError(403, "demo_disabled", "Demo access is disabled.")
            user = get_user_model().objects.create_user(username=f"demo-{uuid4().hex}")
        else:
            user = authenticate(
                request._request,
                username=form.validated_data["login"],
                password=form.validated_data["password"],
            )
            if user is None:
                raise ApiError(
                    401,
                    "invalid_credentials",
                    "The login or password was not accepted.",
                )
        raw, token = ApiToken.issue(user)
        return Response(
            {
                "token": raw,
                "tokenType": "Bearer",
                "expiresAt": token.expires_at.isoformat().replace("+00:00", "Z"),
                "user": user_payload(user),
            },
            status=status.HTTP_201_CREATED,
        )

    def delete(self, request):
        request.auth.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class MeView(APIView):
    def get(self, request):
        return Response({"user": user_payload(request.user)})
