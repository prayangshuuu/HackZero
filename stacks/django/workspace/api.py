from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from hackzero.api import ApiError

from .models import Notification, Project, StoredFile


class ProjectsView(APIView):
    def get(self, request):
        projects = [
            {"id": str(p.pk), "title": p.title, "notes": p.notes}
            for p in Project.objects.filter(owner=request.user)[:50]
        ]
        return Response({"projects": projects})

    def post(self, request):
        title = str(request.data.get("title", "")).strip()
        notes = str(request.data.get("notes", "")).strip()
        if not title or len(title) > 100:
            raise ApiError(400, "invalid_request", "title must be 1 to 100 characters.")
        if len(notes) > 1000:
            raise ApiError(
                400, "invalid_request", "notes must be at most 1000 characters."
            )
        project = Project.objects.create(owner=request.user, title=title, notes=notes)
        return Response(
            {
                "project": {
                    "id": str(project.pk),
                    "title": project.title,
                    "notes": project.notes,
                }
            },
            status=status.HTTP_201_CREATED,
        )


class ProjectDetailView(APIView):
    def delete(self, request, pk):
        deleted, _ = Project.objects.filter(owner=request.user, pk=pk).delete()
        if not deleted:
            raise ApiError(404, "not_found", "Project not found.")
        return Response(status=status.HTTP_204_NO_CONTENT)


class NotificationsView(APIView):
    def get(self, request):
        notifications = [
            {
                "id": str(n.pk),
                "kind": n.kind,
                "message": n.text,
                "seen": n.read,
            }
            for n in Notification.objects.filter(owner=request.user)[:30]
        ]
        files = [
            {"id": str(f.pk), "name": f.name}
            for f in StoredFile.objects.filter(owner=request.user)[:10]
        ]
        return Response({"notifications": notifications, "files": files})


class NotificationsReadView(APIView):
    def post(self, request):
        updated = Notification.objects.filter(owner=request.user, read=False).update(
            read=True
        )
        return Response({"ok": True, "updated": updated})
