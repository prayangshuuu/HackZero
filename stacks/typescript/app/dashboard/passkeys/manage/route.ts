import { isSameOrigin, redirectTo } from "../../../../lib/form-request";
import { deletePasskey, renamePasskey } from "../../../../lib/passkeys";
import { getSession } from "../../../../lib/session";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return new Response(null, { status: 403 });
  const session = await getSession();
  if (!session) return new Response(null, { status: 401 });
  const form = new URLSearchParams(await request.text());
  const intent = form.get("intent");
  if (intent === "rename") {
    await renamePasskey(
      form.get("id") ?? "",
      session.id,
      form.get("name") ?? "",
    );
  } else if (intent === "delete") {
    await deletePasskey(form.get("id") ?? "", session.id);
  }
  return redirectTo("/dashboard/passkeys");
}
