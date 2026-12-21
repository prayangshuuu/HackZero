import { cookies } from "next/headers";
import {
  accountsDb,
  activeAccount,
  authenticateAccount,
  hashPassword,
  passwordIsValid,
} from "../../../../lib/accounts";
import {
  hasFormBody,
  isSameOrigin,
  redirectTo,
} from "../../../../lib/form-request";
import { saveDisplayName } from "../../../../lib/profile";
import { getSession, sessionCookie } from "../../../../lib/session";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return new Response(null, { status: 403 });
  const session = await getSession();
  if (!session) return new Response(null, { status: 401 });
  if (!hasFormBody(request, "application/x-www-form-urlencoded", 4096)) {
    return new Response(null, { status: 400 });
  }

  const form = new URLSearchParams(await request.text());
  const intent = form.get("intent");
  if (intent === "password" || intent === "delete") {
    const account = await activeAccount(session.id);
    const current = String(form.get("currentPassword") ?? "");
    if (!account || !(await authenticateAccount(account.email, current))) {
      return redirectTo("/dashboard/profile?error=password");
    }
    const db = await accountsDb();
    if (intent === "delete") {
      if (account.role === "operator" || form.get("confirmed") !== "1") {
        return new Response("This account cannot be deleted.", { status: 403 });
      }
      await db.execute({
        sql: "DELETE FROM users WHERE id = ?",
        args: [session.id],
      });
    } else {
      const password = String(form.get("newPassword") ?? "");
      if (
        !passwordIsValid(password) ||
        password !== form.get("confirmPassword")
      ) {
        return redirectTo("/dashboard/profile?error=password");
      }
      await db.batch(
        [
          {
            sql: "UPDATE users SET password_hash = ? WHERE id = ?",
            args: [await hashPassword(password), session.id],
          },
          {
            sql: `INSERT INTO account_session_versions VALUES (?, 1)
          ON CONFLICT(user_id) DO UPDATE SET version = version + 1`,
            args: [session.id],
          },
        ],
        "write",
      );
    }
    (await cookies()).delete(sessionCookie);
    return redirectTo("/sign-in");
  }
  const name = form.get("name")?.trim() ?? "";
  if (!name || name.length > 60) {
    return redirectTo("/dashboard/profile?error=name");
  }

  await saveDisplayName(session.id, name);
  return redirectTo("/dashboard/profile");
}
