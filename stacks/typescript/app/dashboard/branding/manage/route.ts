import { resetBranding, updateBranding } from "../../../../lib/branding";
import { isSameOrigin, redirectTo } from "../../../../lib/form-request";
import { getSession } from "../../../../lib/session";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return new Response(null, { status: 403 });
  const session = await getSession();
  if (!session || session.role !== "operator") {
    return new Response(null, { status: 403 });
  }
  const form = new URLSearchParams(await request.text());
  if (form.get("intent") === "reset") {
    await resetBranding();
  } else {
    await updateBranding({
      brandName: form.get("brandName") ?? undefined,
      tagline: form.get("tagline") ?? undefined,
      accentColor: form.get("accentColor") ?? undefined,
    });
  }
  return redirectTo("/dashboard/branding");
}
