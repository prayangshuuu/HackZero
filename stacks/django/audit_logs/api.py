from rest_framework.response import Response
from rest_framework.views import APIView

from hackzero.api import ApiError

from .models import AuditLog


class AuditLogsApi(APIView):
    def get(self, request):
        if not request.user.is_staff:
            raise ApiError(403, "forbidden", "Admin access is required.")
        qs = AuditLog.objects.all()
        action = request.query_params.get("action")
        resource_type = request.query_params.get("resourceType")
        if action:
            qs = qs.filter(action=action)
        if resource_type:
            qs = qs.filter(resource_type=resource_type)
        try:
            limit = min(max(int(request.query_params.get("limit", 50)), 1), 100)
        except ValueError:
            limit = 50
        return Response({"logs": [row.to_payload() for row in qs[:limit]]})


class AuditLogDetailApi(APIView):
    def get(self, request, pk):
        if not request.user.is_staff:
            raise ApiError(403, "forbidden", "Admin access is required.")
        row = AuditLog.objects.filter(pk=pk).first()
        if row is None:
            raise ApiError(404, "not_found", "Audit log entry not found.")
        return Response({"log": row.to_payload()})
