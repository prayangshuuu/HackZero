from datetime import UTC, datetime
from uuid import uuid4

from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from hackzero.api import ApiError


class ChatMessagesView(APIView):
    def get(self, request):
        messages = request.session.get("api_chat_messages", [])
        return Response({"messages": messages})

    def post(self, request):
        content = request.data.get("content")
        if not isinstance(content, str) or not content.strip() or len(content) > 1000:
            raise ApiError(
                400, "invalid_request", "content must be 1 to 1000 characters."
            )
        clean = content.strip()
        role = "admin" if request.user.is_staff else "user"
        now = datetime.now(UTC).isoformat().replace("+00:00", "Z")
        user_msg = {
            "id": uuid4().hex,
            "role": "user",
            "content": clean,
            "createdAt": now,
        }
        reply_msg = {
            "id": uuid4().hex,
            "role": "assistant",
            "content": f'Local assistant ({role}): received "{clean[:120]}".',
            "createdAt": now,
        }
        history = list(request.session.get("api_chat_messages", []))
        history.extend([user_msg, reply_msg])
        request.session["api_chat_messages"] = history[-50:]
        return Response(
            {"message": user_msg, "reply": reply_msg},
            status=status.HTTP_201_CREATED,
        )
