from django.contrib.auth.decorators import login_required
from django.http import HttpResponseForbidden
from django.shortcuts import render

from .models import AuditLog


@login_required
def index(request):
    if not request.user.is_staff:
        return HttpResponseForbidden("Staff access required.")
    logs = AuditLog.objects.all()[:50]
    return render(request, "audit_logs/index.html", {"logs": logs})
