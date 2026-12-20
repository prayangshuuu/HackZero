import { NextResponse } from "next/server";
import { apiError } from "../../../../../../lib/api";
import { requireApiUser } from "../../../../../../lib/api-auth";
import { deleteAiDocument } from "../../../../../../lib/ai/rag";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiUser(request);
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  const removed = await deleteAiDocument(auth.user.id, id);
  if (!removed) {
    return apiError(404, "not_found", "Document not found.");
  }
  return NextResponse.json({ deleted: true, id });
}
