import { cookies } from "next/headers";
import { isSameOrigin } from "../../../../lib/form-request";
import { registrationOptions } from "../../../../lib/passkeys";
import { getSession } from "../../../../lib/session";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return new Response(null, { status: 403 });
  const origin = new URL(request.headers.get("origin")!);
  const session = await getSession();
  if (!session) return new Response(null, { status: 401 });
  const options = await registrationOptions(session.id, origin.hostname);
  if (!options)
    return Response.json(
      { error: "Sign in to a registered account first." },
      { status: 403 },
    );
  (await cookies()).set("hackzero_pk_reg", options.challenge, {
    httpOnly: true,
    secure: origin.protocol === "https:",
    sameSite: "lax",
    path: "/",
    maxAge: 300,
  });
  return Response.json(options, { headers: { "Cache-Control": "no-store" } });
}
