from django.utils import timezone
from rest_framework.authentication import BaseAuthentication
from rest_framework.exceptions import AuthenticationFailed

from .models import ApiToken, digest


class BearerTokenAuthentication(BaseAuthentication):
    def authenticate(self, request):
        scheme, _, raw = request.headers.get("Authorization", "").partition(" ")
        if scheme.lower() != "bearer":
            return None
        raw = raw.strip()
        token = None
        if raw and len(raw) <= 128:
            token = (
                ApiToken.objects.select_related("user")
                .filter(key_hash=digest(raw), expires_at__gt=timezone.now())
                .first()
            )
        if token is None or not token.user.is_active:
            raise AuthenticationFailed("The token is not valid or has expired.")
        return token.user, token

    def authenticate_header(self, request):
        return 'Bearer realm="api"'
