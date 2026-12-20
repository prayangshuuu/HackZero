import { getSession } from "../../../../lib/session";
import {
  hasFormBody,
  isSameOrigin,
  redirectTo,
} from "../../../../lib/form-request";
import {
  addProject,
  deleteProject,
  renameProject,
  saveProfile,
  seedWorkspace,
} from "../../../../lib/workspace/data";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return new Response(null, { status: 403 });
  const session = await getSession();
  if (!session) return new Response(null, { status: 401 });
  if (!hasFormBody(request, "application/x-www-form-urlencoded", 4096)) {
    return new Response(null, { status: 400 });
  }

  const form = new URLSearchParams(await request.text());
  const id = form.get("id") ?? "";
  const title = form.get("title")?.trim() ?? "";
  const name = form.get("name")?.trim() ?? "";
  const owner = session.id;
  switch (form.get("intent")) {
    case "save-profile":
      if (!name || name.length > 60)
        return redirectTo("/dashboard/workspace?error=profile");
      await saveProfile(owner, name);
      break;
    case "add-project":
      if (!title || title.length > 100)
        return redirectTo("/dashboard/workspace?error=title");
      if (!(await addProject(owner, title)))
        return redirectTo("/dashboard/workspace?error=limit");
      break;
    case "rename-project":
      if (!title || title.length > 100)
        return redirectTo("/dashboard/workspace?error=title");
      if (!id || id.length > 36 || !(await renameProject(owner, id, title))) {
        return new Response(null, { status: 404 });
      }
      break;
    case "delete-project":
      if (!id || id.length > 36 || !(await deleteProject(owner, id))) {
        return new Response(null, { status: 404 });
      }
      break;
    case "seed":
      await seedWorkspace(owner);
      break;
    default:
      return new Response(null, { status: 400 });
  }
  return redirectTo("/dashboard/workspace");
}
