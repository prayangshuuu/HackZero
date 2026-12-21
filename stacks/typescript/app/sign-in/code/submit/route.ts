import { after } from "next/server";
import { cookies } from "next/headers";
import {
  issueEmailSignInCode,
  verifyEmailSignInCode,
} from "../../../../lib/email-sign-in";
import { deliverEmailCode } from "../../../../lib/email-sign-in/mail";
import {
  hasFormBody,
  isSameOrigin,
  redirectTo,
} from "../../../../lib/form-request";
import {
  issueSession,
  sessionCookie,
  sessionConfigurationReady,
  sessionSeconds,
} from "../../../../lib/session";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return new Response(null, { status: 403 });
  if (!sessionConfigurationReady()) return new Response(null, { status: 503 });
  if (!hasFormBody(request, "application/x-www-form-urlencoded", 4096))
    return new Response(null, { status: 400 });
  const form = new URLSearchParams(await request.text());
  const intent = form.get("intent");
  const email = (form.get("email") ?? "").trim().toLowerCase();

  if (intent === "request") {
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+$/.test(email)) {
      return new Response(null, { status: 400 });
    }
    const { challenge, code } = await issueEmailSignInCode(email);
    if (code) {
      after(async () => {
        try {
          await deliverEmailCode(email, code);
        } catch {
          // Transport failures do not disclose which accounts exist.
        }
      });
    }
    return redirectTo(
      `/sign-in/code?challenge=${encodeURIComponent(challenge)}&email=${encodeURIComponent(email)}`,
    );
  }
  if (intent === "verify") {
    const challenge = form.get("challenge") ?? "";
    const code = (form.get("code") ?? "").trim();
    const verified = await verifyEmailSignInCode(email, challenge, code);
    if (!verified.ok) {
      return redirectTo(
        `/sign-in/code?challenge=${encodeURIComponent(challenge)}&email=${encodeURIComponent(email)}&error=${encodeURIComponent("That code is invalid or expired.")}`,
      );
    }
    const token = await issueSession("member", verified.userId);
    const secure =
      request.headers.get("origin")?.startsWith("https://") ?? true;
    (await cookies()).set(sessionCookie, token, {
      httpOnly: true,
      secure,
      sameSite: "lax",
      path: "/",
      maxAge: sessionSeconds,
    });
    return redirectTo("/dashboard");
  }
  return new Response(null, { status: 400 });
}
