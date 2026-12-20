import { NextResponse } from "next/server";
import { apiError } from "../../../../../../lib/api";
import { requireApiUser } from "../../../../../../lib/api-auth";
import { deleteProject } from "../../../../../../lib/workspace/data";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiUser(request);
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  const deleted = await deleteProject(auth.user.id, id);
  if (!deleted) {
    return apiError(404, "not_found", "Project not found.");
  }
  return new NextResponse(null, { status: 204 });
}
