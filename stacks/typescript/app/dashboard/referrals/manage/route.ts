import { isSameOrigin, redirectTo } from "../../../../lib/form-request";
import {
  createReferralCode,
  revokeReferralCode,
  renameReferralCode,
} from "../../../../lib/referrals";
import { getSession } from "../../../../lib/session";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return new Response(null, { status: 403 });
  const session = await getSession();
  if (!session) return new Response(null, { status: 401 });
  const form = new URLSearchParams(await request.text());
  if (form.get("intent") === "create") {
    await createReferralCode({
      userId: session.id,
      label: form.get("label") ?? "Invite",
    });
  } else if (form.get("intent") === "rename") {
    await renameReferralCode(
      form.get("id") ?? "",
      session.id,
      form.get("label") ?? "",
    );
  } else if (form.get("intent") === "revoke") {
    await revokeReferralCode(form.get("id") ?? "", session.id);
  }
  return redirectTo("/dashboard/referrals");
}
