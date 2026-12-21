import type { RegistrationResponseJSON } from "@simplewebauthn/server";
import { cookies } from "next/headers";
import { hasFormBody, isSameOrigin } from "../../../../lib/form-request";
import { finishPasskeyRegistration } from "../../../../lib/passkeys";
import { getSession } from "../../../../lib/session";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return new Response(null, { status: 403 });
  if (!hasFormBody(request, "application/json", 32768))
    return new Response(null, { status: 400 });
  const session = await getSession();
  if (!session) return new Response(null, { status: 401 });
  const jar = await cookies();
  const challenge = jar.get("hackzero_pk_reg")?.value;
  if (!challenge)
    return Response.json(
      { error: "Start passkey registration first." },
      { status: 400 },
    );
  jar.delete("hackzero_pk_reg");
  try {
    const body = (await request.json()) as {
      name?: string;
      credential: RegistrationResponseJSON;
    };
    const origin = new URL(request.headers.get("origin")!);
    const saved = await finishPasskeyRegistration({
      userId: session.id,
      name: typeof body.name === "string" ? body.name : "Passkey",
      response: body.credential,
      challenge,
      origin,
    });
    if (saved) return Response.json({ status: "ok" }, { status: 201 });
  } catch {
    // Invalid passkey responses receive a generic error.
  }
  return Response.json(
    { error: "Could not register that passkey." },
    { status: 400 },
  );
}
