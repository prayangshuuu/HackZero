import re

from system_settings.models import SystemSettings

HEX_COLOR = re.compile(r"#[0-9a-fA-F]{6}")


def identity(_request):
    settings = SystemSettings.get_solo()
    default = SystemSettings._meta.get_field("primary_color").get_default()
    return {
        "brand_name": settings.app_name,
        "brand_accent": settings.primary_color
        if settings.primary_color != default
        and HEX_COLOR.fullmatch(settings.primary_color)
        else "",
    }
