import re
from io import BytesIO

from django.contrib.auth import get_user_model
from django.contrib.auth.decorators import login_required
from django.core.exceptions import PermissionDenied
from django.db import transaction
from django.http import FileResponse, Http404, HttpResponseBadRequest
from django.shortcuts import get_object_or_404, redirect, render
from django.views.decorators.cache import never_cache
from django.views.decorators.http import (
    require_http_methods,
    require_POST,
    require_safe,
)

from .forms import EmailForm, ProjectForm, UploadForm
from .mail import delivery_config, send_test_email
from .models import Notification, Project, StoredFile


def lock_owner(user):
    get_user_model().objects.select_for_update().get(pk=user.pk)


def notify(user, kind, text):
    with transaction.atomic():
        lock_owner(user)
        notices = Notification.objects.filter(owner=user)
        notices.create(owner=user, kind=kind, text=text)
        expired = list(notices.values_list("pk", flat=True)[30:])
        if expired:
            notices.filter(pk__in=expired).delete()


@never_cache
def render_index(request, *, status=200, **bound_forms):
    owner = request.user
    context = {
        "projects": Project.objects.filter(owner=owner),
        "files": StoredFile.objects.filter(owner=owner).defer("content"),
        "notifications": Notification.objects.filter(owner=owner)[:30],
        "project_form": ProjectForm(),
        "upload_form": UploadForm(),
        "email_form": EmailForm(),
        "can_deliver": owner.is_staff and delivery_config() is not None,
        **bound_forms,
    }
    return render(request, "workspace/index.html", context, status=status)


@require_safe
@login_required
def index(request):
    return render_index(request)


@require_POST
@login_required
def create_project(request):
    form = ProjectForm(request.POST)
    if not form.is_valid():
        return render_index(request, status=400, project_form=form)
    owner = request.user
    with transaction.atomic():
        lock_owner(owner)
        if Project.objects.filter(owner=owner).count() >= 50:
            form.add_error(None, "This workspace supports up to 50 projects.")
            return render_index(request, status=400, project_form=form)
        project = form.save(commit=False)
        project.owner = owner
        project.save()
    return redirect("workspace:index")


@require_http_methods(["GET", "HEAD", "POST"])
@never_cache
@login_required
def edit_project(request, pk):
    project = get_object_or_404(Project, pk=pk, owner=request.user)
    form = ProjectForm(
        request.POST if request.method == "POST" else None, instance=project
    )
    if request.method == "POST" and form.is_valid():
        updated = Project.objects.filter(pk=pk, owner=request.user).update(
            **form.cleaned_data
        )
        if not updated:
            raise Http404
        return redirect("workspace:index")
    return render(
        request,
        "workspace/edit.html",
        {"project": project, "form": form},
        status=400 if request.method == "POST" else 200,
    )


@require_POST
@login_required
def delete_project(request, pk):
    get_object_or_404(Project, pk=pk, owner=request.user).delete()
    return redirect("workspace:index")


@require_POST
@login_required
def upload(request):
    form = UploadForm(request.POST, request.FILES)
    if not form.is_valid():
        return render_index(request, status=400, upload_form=form)
    file = form.cleaned_data["file"]
    owner = request.user
    name = re.sub(r"[^A-Za-z0-9._ -]", "_", file.name).strip()
    if not name.strip("."):
        name = "download"
    with transaction.atomic():
        lock_owner(owner)
        if StoredFile.objects.filter(owner=owner).count() >= 10:
            form.add_error(
                None,
                "Delete a file before adding another. This workspace supports 10 files.",
            )
            return render_index(request, status=400, upload_form=form)
        StoredFile.objects.create(owner=owner, name=name, content=file.read())
        notify(owner, Notification.Kind.FILE, name)
    return redirect("workspace:index")


@require_safe
@never_cache
@login_required
def download(request, pk):
    file = get_object_or_404(StoredFile, pk=pk, owner=request.user)
    return FileResponse(
        BytesIO(file.content),
        as_attachment=True,
        filename=file.name,
        content_type="application/octet-stream",
        headers={"X-Content-Type-Options": "nosniff"},
    )


@require_POST
@login_required
def delete_file(request, pk):
    get_object_or_404(
        StoredFile.objects.defer("content"), pk=pk, owner=request.user
    ).delete()
    return redirect("workspace:index")


@require_POST
@login_required
def email(request):
    intent = request.POST.get("intent")
    if intent not in {"preview", "deliver"}:
        return HttpResponseBadRequest()
    config = None
    if intent == "deliver":
        if not request.user.is_staff or (config := delivery_config()) is None:
            raise PermissionDenied

    form = EmailForm(request.POST)
    if not form.is_valid():
        return render_index(request, status=400, email_form=form)
    message = form.cleaned_data["message"]
    if config is not None:
        accepted = send_test_email(config, message)
        result = "Accepted by SMTP" if accepted else "SMTP did not confirm acceptance"
        notify(request.user, Notification.Kind.DELIVERY, result)
    else:
        notify(request.user, Notification.Kind.PREVIEW, message)
    return redirect("workspace:index")


@require_POST
@login_required
def mark_read(request):
    Notification.objects.filter(owner=request.user, read=False).update(read=True)
    return redirect("workspace:index")
