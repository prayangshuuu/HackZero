import type { AuthenticationResponseJSON } from "@simplewebauthn/server";
import { cookies } from "next/headers";
import { hasFormBody, isSameOrigin } from "../../../lib/form-request";
import { finishPasskeySignIn } from "../../../lib/passkeys";
import {
  issueSession,
  sessionCookie,
  sessionConfigurationReady,
  sessionSeconds,
} from "../../../lib/session";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return new Response(null, { status: 403 });
  if (!hasFormBody(request, "application/json", 32768))
    return new Response(null, { status: 400 });
  if (!sessionConfigurationReady()) return new Response(null, { status: 503 });
  const cookieStore = await cookies();
  const challenge = cookieStore.get("hackzero_pk_auth")?.value;
  if (!challenge) {
    return Response.json(
      { error: "No sign-in challenge active." },
      { status: 400 },
    );
  }
  cookieStore.delete("hackzero_pk_auth");
  try {
    const response = (await request.json()) as AuthenticationResponseJSON;
    const origin = new URL(request.headers.get("origin")!);
    const verified = await finishPasskeySignIn(response, challenge, origin);
    if (!verified) {
      return Response.json(
        { error: "Invalid passkey assertion." },
        { status: 401 },
      );
    }
    const token = await issueSession("member", verified);
    const secure =
      request.headers.get("origin")?.startsWith("https://") ?? true;
    cookieStore.set(sessionCookie, token, {
      httpOnly: true,
      secure,
      sameSite: "lax",
      path: "/",
      maxAge: sessionSeconds,
    });
    return Response.json({ redirect: "/dashboard" });
  } catch {
    return Response.json(
      { error: "Invalid passkey assertion." },
      { status: 401 },
    );
  }
}
