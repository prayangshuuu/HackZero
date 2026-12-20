import {
  hasFormBody,
  isSameOrigin,
  redirectTo,
} from "../../../../lib/form-request";
import { getSession } from "../../../../lib/session";
import { addTask, deleteTask, setTaskState } from "../../../../lib/tasks/data";

const path = "/dashboard/tasks";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return new Response(null, { status: 403 });
  const session = await getSession();
  if (!session) return new Response(null, { status: 401 });
  if (!hasFormBody(request, "application/x-www-form-urlencoded", 4096)) {
    return new Response(null, { status: 400 });
  }

  const form = new URLSearchParams(await request.text());
  const intent = form.get("intent");
  if (intent === "add") {
    const title = form.get("title")?.trim() ?? "";
    if (!title || title.length > 120) return redirectTo(path + "?error=title");
    if (!(await addTask(session.id, title)))
      return redirectTo(path + "?error=limit");
    return redirectTo(path);
  }
  if (intent !== "delete" && intent !== "complete" && intent !== "reopen") {
    return new Response(null, { status: 400 });
  }

  const id = form.get("id");
  if (!id || id.length !== 36) return new Response(null, { status: 404 });
  const changed =
    intent === "delete"
      ? await deleteTask(session.id, id)
      : await setTaskState(session.id, id, intent === "complete");
  return changed ? redirectTo(path) : new Response(null, { status: 404 });
}
