import { accountsDb } from "../../../../lib/accounts";
import {
  createApiKey,
  renameApiKey,
  revokeApiKey,
} from "../../../../lib/api-keys";
import { isSameOrigin, redirectTo } from "../../../../lib/form-request";
import { getSession } from "../../../../lib/session";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return new Response(null, { status: 403 });
  const session = await getSession();
  if (!session) return new Response(null, { status: 401 });
  const form = new URLSearchParams(await request.text());
  const intent = form.get("intent");
  if (intent === "create") {
    if (session.id !== "operator") {
      const db = await accountsDb();
      const account = await db.execute({
        sql: "SELECT 1 FROM users WHERE id = ? AND active = 1",
        args: [session.id],
      });
      if (!account.rows.length)
        return new Response("Sign in to a registered account to issue keys.", {
          status: 403,
        });
    }
    const name = (form.get("name") ?? "").trim();
    if (!name || name.length > 80)
      return new Response("Enter a key label.", { status: 400 });
    const { secret } = await createApiKey({
      userId: session.id,
      name,
      scopes: form.get("scopes") ?? "read",
    });
    return new Response(
      `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>New API key | HackZero</title><main><h1>New API key</h1><p>Copy this key now. It is shown only once.</p><p><code>${secret}</code></p><a href="/dashboard/api-keys">Back to API keys</a></main></html>`,
      {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
          "Referrer-Policy": "no-referrer",
        },
      },
    );
  }
  if (intent === "rename") {
    await renameApiKey(
      form.get("id") ?? "",
      session.id,
      form.get("name") ?? "",
    );
  }
  if (intent === "revoke") {
    await revokeApiKey(form.get("id") ?? "", session.id);
  }
  return redirectTo("/dashboard/api-keys");
}
