import { isSameOrigin, redirectTo } from "../../../../lib/form-request";
import {
  createHelpArticle,
  deleteHelpArticle,
  updateHelpArticle,
} from "../../../../lib/help-portal";
import { getSession } from "../../../../lib/session";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return new Response(null, { status: 403 });
  const session = await getSession();
  if (!session || session.role !== "operator") {
    return new Response(null, { status: 403 });
  }
  const form = new URLSearchParams(await request.text());
  const intent = form.get("intent");
  if (intent === "create" || intent === "edit") {
    const article = {
      title: form.get("title") ?? "",
      category: form.get("category") ?? "General",
      body: form.get("body") ?? "",
      published: form.get("published") === "1",
    };
    if (
      !article.title.trim() ||
      !article.body.trim() ||
      article.body.length > 16000
    )
      return new Response("Enter a title and article content.", {
        status: 400,
      });
    if (intent === "create") await createHelpArticle(article);
    else if (!(await updateHelpArticle(form.get("id") ?? "", article)))
      return new Response(null, { status: 404 });
  } else if (intent === "delete") {
    await deleteHelpArticle(form.get("id") ?? "");
  }
  return redirectTo("/dashboard/help");
}
