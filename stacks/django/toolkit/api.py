from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from hackzero.api import ApiError

from .models import Task


class TasksView(APIView):
    def get(self, request):
        tasks = [
            {"id": str(t.pk), "title": t.title, "done": t.done}
            for t in Task.objects.filter(owner=request.user)[:50]
        ]
        return Response({"tasks": tasks})

    def post(self, request):
        title = str(request.data.get("title", "")).strip()
        if not title or len(title) > 120:
            raise ApiError(400, "invalid_request", "title must be 1 to 120 characters.")
        task = Task.objects.create(owner=request.user, title=title)
        return Response(
            {"task": {"id": str(task.pk), "title": task.title, "done": task.done}},
            status=status.HTTP_201_CREATED,
        )


class TaskDetailView(APIView):
    def patch(self, request, pk):
        task = Task.objects.filter(owner=request.user, pk=pk).first()
        if task is None:
            raise ApiError(404, "not_found", "Task not found.")
        done = request.data.get("done")
        task.done = bool(done) if isinstance(done, bool) else not task.done
        task.save(update_fields=["done"])
        return Response(
            {"task": {"id": str(task.pk), "title": task.title, "done": task.done}}
        )

    def delete(self, request, pk):
        deleted, _ = Task.objects.filter(owner=request.user, pk=pk).delete()
        if not deleted:
            raise ApiError(404, "not_found", "Task not found.")
        return Response(status=status.HTTP_204_NO_CONTENT)


class TextInspectView(APIView):
    def post(self, request):
        text = request.data.get("text")
        if not isinstance(text, str):
            raise ApiError(400, "invalid_request", "text string is required.")
        lines = 0 if text == "" else len(text.splitlines())
        words = 0 if not text.strip() else len(text.split())
        return Response({"characters": len(text), "words": words, "lines": lines})
