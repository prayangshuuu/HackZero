import { isSameOrigin, redirectTo } from "../../../../lib/form-request";
import { getSession } from "../../../../lib/session";
import {
  createManagedUser,
  deleteManagedUser,
  updateManagedUser,
} from "../../../../lib/user-management";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return new Response(null, { status: 403 });
  const session = await getSession();
  if (!session || session.role !== "operator") {
    return new Response(null, { status: 403 });
  }
  const form = new URLSearchParams(await request.text());
  const intent = form.get("intent");
  const id = form.get("id") ?? "";
  if (id && id === session.id)
    return new Response("Manage your own account in Account settings.", {
      status: 403,
    });
  const role = form.get("role") === "operator" ? "operator" : "member";
  if (intent === "create") {
    try {
      await createManagedUser({
        name: form.get("name") ?? "",
        email: form.get("email") ?? "",
        password: form.get("password") ?? "",
        role,
      });
    } catch {
      return new Response("Check the account details and try again.", {
        status: 400,
      });
    }
  } else if (intent === "edit") {
    if (
      !(await updateManagedUser(id, {
        name: form.get("name") ?? "",
        role,
        active: form.get("active") === "1",
      }))
    )
      return new Response(null, { status: 404 });
  } else if (intent === "toggle") {
    await updateManagedUser(id, { active: form.get("active") === "1" });
  } else if (intent === "delete") {
    if (!(await deleteManagedUser(id)))
      return new Response(null, { status: 404 });
  } else {
    return new Response(null, { status: 400 });
  }
  return redirectTo("/dashboard/users");
}
