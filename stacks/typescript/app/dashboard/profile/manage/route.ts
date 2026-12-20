import {
  hasFormBody,
  isSameOrigin,
  redirectTo,
} from "../../../../lib/form-request";
import { saveDisplayName } from "../../../../lib/profile";
import { getSession } from "../../../../lib/session";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return new Response(null, { status: 403 });
  const session = await getSession();
  if (!session) return new Response(null, { status: 401 });
  if (!hasFormBody(request, "application/x-www-form-urlencoded", 4096)) {
    return new Response(null, { status: 400 });
  }

  const form = new URLSearchParams(await request.text());
  const name = form.get("name")?.trim() ?? "";
  if (!name || name.length > 60) {
    return redirectTo("/dashboard/profile?error=name");
  }

  await saveDisplayName(session.id, name);
  return redirectTo("/dashboard/profile");
}
