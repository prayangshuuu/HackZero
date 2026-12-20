import { NextResponse } from "next/server";
import { apiError, parseJsonBody } from "../../../../../lib/api";
import { requireApiUser } from "../../../../../lib/api-auth";
import { addProject, getWorkspace } from "../../../../../lib/workspace/data";

export async function GET(request: Request) {
  const auth = await requireApiUser(request);
  if (!auth.ok) return auth.response;
  const ws = await getWorkspace(auth.user.id);
  return NextResponse.json({
    displayName: ws.displayName,
    projects: ws.projects,
  });
}

export async function POST(request: Request) {
  const auth = await requireApiUser(request);
  if (!auth.ok) return auth.response;
  const body = await parseJsonBody<{ title?: unknown }>(request);
  const title = typeof body?.title === "string" ? body.title.trim() : "";
  if (!title || title.length > 120) {
    return apiError(
      400,
      "invalid_request",
      "title must be 1 to 120 characters.",
    );
  }
  const created = await addProject(auth.user.id, title);
  if (!created) {
    return apiError(400, "invalid_request", "Project limit reached.");
  }
  const ws = await getWorkspace(auth.user.id);
  const project = ws.projects.find((p) => p.title === title) ?? ws.projects[0];
  return NextResponse.json({ project }, { status: 201 });
}
