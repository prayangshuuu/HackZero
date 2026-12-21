import { cookies } from "next/headers";
import { isSameOrigin, redirectTo } from "../../../lib/form-request";
import { recordReferralUse } from "../../../lib/referrals";
import { registerUser } from "../../../lib/registration";
import {
  issueSession,
  sessionCookie,
  sessionConfigurationReady,
  sessionSeconds,
} from "../../../lib/session";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return new Response(null, { status: 403 });
  if (!sessionConfigurationReady()) return new Response(null, { status: 503 });
  const form = new URLSearchParams(await request.text());
  const result = await registerUser({
    name: form.get("name") ?? "",
    email: form.get("email") ?? "",
    password: form.get("password") ?? "",
  });
  if (!result.ok) {
    return redirectTo(`/register?error=${encodeURIComponent(result.error)}`);
  }
  await recordReferralUse(form.get("ref") ?? "");
  const token = await issueSession("member", result.user.id);
  const secure = request.headers.get("origin")?.startsWith("https://") ?? true;
  (await cookies()).set(sessionCookie, token, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: sessionSeconds,
  });
  return redirectTo("/dashboard");
}
