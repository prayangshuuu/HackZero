import { NextResponse } from "next/server";
import { apiError, parseJsonBody } from "../../../../../lib/api";
import { requireApiUser } from "../../../../../lib/api-auth";
import { addTask, getTasks } from "../../../../../lib/tasks/data";

export async function GET(request: Request) {
  const auth = await requireApiUser(request);
  if (!auth.ok) return auth.response;
  const tasks = await getTasks(auth.user.id);
  return NextResponse.json({ tasks });
}

export async function POST(request: Request) {
  const auth = await requireApiUser(request);
  if (!auth.ok) return auth.response;
  const body = await parseJsonBody<{ title?: unknown }>(request);
  const title = typeof body?.title === "string" ? body.title.trim() : "";
  if (!title || title.length > 160) {
    return apiError(
      400,
      "invalid_request",
      "title must be 1 to 160 characters.",
    );
  }
  const ok = await addTask(auth.user.id, title);
  if (!ok) {
    return apiError(400, "invalid_request", "Task limit reached.");
  }
  const tasks = await getTasks(auth.user.id);
  return NextResponse.json({ task: tasks[0] }, { status: 201 });
}
