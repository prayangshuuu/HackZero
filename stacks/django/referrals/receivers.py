from django.dispatch import receiver

from signup.views import account_registered

from .models import ReferralAttribution, ReferralLink


@receiver(account_registered, dispatch_uid="hackzero.referrals.record_signup")
def record_signup(sender, user, request, **kwargs):
    code = request.GET.get("ref", "")
    if not code or len(code) > 32:
        return
    link = (
        ReferralLink.objects.select_for_update()
        .filter(code=code, revoked_at=None)
        .first()
    )
    if link and link.owner_id != user.pk:
        ReferralAttribution.objects.create(link=link, new_user=user)
