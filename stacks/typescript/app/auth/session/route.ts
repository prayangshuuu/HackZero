import { authenticateAccount } from "../../../lib/accounts";
import { cookies } from "next/headers";
import { isSameOrigin, redirectTo } from "../../../lib/form-request";
import {
  acceptsOperatorToken,
  issueSession,
  sessionCookie,
  sessionConfigurationReady,
  sessionSeconds,
} from "../../../lib/session";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return new Response(null, { status: 403 });

  const contentType = request.headers.get("content-type")?.split(";")[0];
  const length = Number(request.headers.get("content-length"));
  if (contentType !== "application/x-www-form-urlencoded") {
    return new Response(null, { status: 415 });
  }
  if (!Number.isInteger(length) || length < 1 || length > 4096) {
    return new Response(null, { status: 400 });
  }
  const form = new URLSearchParams(await request.text());
  const intent = form.get("intent");
  const cookieStore = await cookies();
  const secure = request.headers.get("origin")?.startsWith("https://") ?? true;
  const attributes = {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
  } as const;

  if (intent === "sign-out") {
    cookieStore.set(sessionCookie, "", { ...attributes, maxAge: 0 });
    return redirectTo("/");
  }
  if (!sessionConfigurationReady()) return new Response(null, { status: 503 });
  const account =
    intent === "password"
      ? await authenticateAccount(
          form.get("email") ?? "",
          form.get("password") ?? "",
        )
      : null;
  if (intent === "password" && !account)
    return redirectTo("/sign-in?error=credentials");
  if (intent === "operator") {
    if (!acceptsOperatorToken(form.get("token") ?? "")) {
      return redirectTo("/sign-in?error=credentials");
    }
  } else if (intent !== "demo" && intent !== "password") {
    return new Response(null, { status: 400 });
  }

  const token = await issueSession(
    account?.role ?? (intent === "operator" ? "operator" : "member"),
    account?.id,
  );
  cookieStore.set(sessionCookie, token, {
    ...attributes,
    maxAge: sessionSeconds,
  });
  return redirectTo("/dashboard");
}
