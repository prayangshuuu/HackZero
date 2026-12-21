from django.contrib.auth.decorators import login_required
from django.core.exceptions import PermissionDenied
from django.core.paginator import Paginator
from django.db.models import Q
from django.shortcuts import get_object_or_404, redirect, render
from django.views.decorators.cache import never_cache
from django.views.decorators.http import (
    require_http_methods,
    require_POST,
    require_safe,
)

from .forms import ArticleForm
from .models import Article


def require_staff(request):
    if not request.user.is_staff or not request.user.has_usable_password():
        raise PermissionDenied


@require_safe
def browse(request):
    query = request.GET.get("q", "").strip()[:100]
    articles = Article.objects.filter(published=True)
    if query:
        articles = articles.filter(Q(title__icontains=query) | Q(body__icontains=query))
    page = Paginator(articles, 20).get_page(request.GET.get("page"))
    return render(request, "help_portal/browse.html", {"page": page, "query": query})


@require_safe
def read(request, slug):
    article = get_object_or_404(Article, slug=slug, published=True)
    return render(request, "help_portal/read.html", {"article": article})


@login_required
@never_cache
@require_safe
def manage(request):
    require_staff(request)
    page = Paginator(Article.objects.all(), 20).get_page(request.GET.get("page"))
    return render(request, "help_portal/manage.html", {"page": page})


@login_required
@never_cache
@require_http_methods(["GET", "HEAD", "POST"])
def edit(request, pk=None):
    require_staff(request)
    article = get_object_or_404(Article, pk=pk) if pk is not None else None
    form = ArticleForm(
        request.POST if request.method == "POST" else None, instance=article
    )
    if request.method == "POST" and form.is_valid():
        form.save()
        return redirect("help_portal:manage")
    return render(request, "help_portal/edit.html", {"form": form, "article": article})


@login_required
@never_cache
@require_POST
def delete(request, pk):
    require_staff(request)
    get_object_or_404(Article, pk=pk).delete()
    return redirect("help_portal:manage")
