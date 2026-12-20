"""Shared REST API plumbing: the contract's error format, JSON 404s and health."""

from django.core.exceptions import PermissionDenied
from django.http import Http404, JsonResponse
from django.views.defaults import page_not_found
from rest_framework import exceptions
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.views import exception_handler as drf_exception_handler

CODES = (
    (exceptions.Throttled, "rate_limited"),
    (exceptions.NotAuthenticated, "unauthorized"),
    (exceptions.AuthenticationFailed, "unauthorized"),
    (exceptions.PermissionDenied, "forbidden"),
    (PermissionDenied, "forbidden"),
    (exceptions.NotFound, "not_found"),
    (Http404, "not_found"),
    (exceptions.MethodNotAllowed, "method_not_allowed"),
)


class ApiError(exceptions.APIException):
    """An error with an explicit contract code, such as invalid_credentials."""

    def __init__(self, status_code, code, message):
        self.status_code = status_code
        self.error_code = code
        super().__init__(message)


def error_body(code, message):
    return {"error": {"code": code, "message": message}}


def first_message(detail):
    if isinstance(detail, dict):
        for field, value in detail.items():
            message = first_message(value)
            return message if field == "non_field_errors" else f"{field}: {message}"
    if isinstance(detail, list):
        return first_message(detail[0]) if detail else "The request was not accepted."
    return str(detail)


def exception_handler(exc, context):
    response = drf_exception_handler(exc, context)
    if response is None:
        return None
    code = getattr(exc, "error_code", None) or next(
        (name for kind, name in CODES if isinstance(exc, kind)), "invalid_request"
    )
    detail = getattr(exc, "detail", None)
    message = first_message(detail) if detail is not None else "Not found."
    response.data = error_body(code, message)
    return response


def not_found(request, exception):
    if request.path.startswith("/api/"):
        return JsonResponse(error_body("not_found", "Not found."), status=404)
    return page_not_found(request, exception)


class Health(APIView):
    authentication_classes = []
    permission_classes = []

    def get(self, request):
        return Response({"status": "ok"})
