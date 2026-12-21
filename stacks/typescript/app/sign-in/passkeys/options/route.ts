import { cookies } from "next/headers";
import { isSameOrigin } from "../../../../lib/form-request";
import { authenticationOptions } from "../../../../lib/passkeys";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return new Response(null, { status: 403 });
  const origin = new URL(request.headers.get("origin")!);

  const options = await authenticationOptions(origin.hostname);

  (await cookies()).set("hackzero_pk_auth", options.challenge, {
    httpOnly: true,
    secure: origin.protocol === "https:",
    sameSite: "lax",
    path: "/",
    maxAge: 300,
  });
  return Response.json(options, { headers: { "Cache-Control": "no-store" } });
}
