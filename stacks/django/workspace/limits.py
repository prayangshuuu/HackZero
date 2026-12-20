from django.http import HttpResponse

MAX_FILE_BYTES = 256 * 1024


class UploadLimitMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        return self.get_response(request)

    def process_view(self, request, view_func, view_args, view_kwargs):
        if (
            request.method != "POST"
            or request.resolver_match.view_name != "workspace:upload"
        ):
            return None
        try:
            length = int(request.META.get("CONTENT_LENGTH", ""))
        except ValueError:
            return HttpResponse(status=400)
        if not 0 < length <= MAX_FILE_BYTES + 4096:
            return HttpResponse(status=413)
        return None
