import { NextResponse } from "next/server";
import { apiError, parseJsonBody } from "../../../../../../lib/api";
import { requireApiUser } from "../../../../../../lib/api-auth";
import {
  deleteTask,
  getTasks,
  setTaskState,
} from "../../../../../../lib/tasks/data";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiUser(request);
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  const body = await parseJsonBody<{ done?: unknown }>(request);
  const current = (await getTasks(auth.user.id)).find((t) => t.id === id);
  if (!current) {
    return apiError(404, "not_found", "Task not found.");
  }
  const done = typeof body?.done === "boolean" ? body.done : !current.done;
  await setTaskState(auth.user.id, id, done);
  return NextResponse.json({ task: { ...current, done } });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiUser(request);
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  const deleted = await deleteTask(auth.user.id, id);
  if (!deleted) {
    return apiError(404, "not_found", "Task not found.");
  }
  return new NextResponse(null, { status: 204 });
}
