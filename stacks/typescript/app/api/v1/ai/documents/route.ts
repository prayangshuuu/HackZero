import { NextResponse } from "next/server";
import { apiError, parseJsonBody } from "../../../../../lib/api";
import { requireApiUser } from "../../../../../lib/api-auth";
import { indexAiDocument, listAiDocuments } from "../../../../../lib/ai/rag";

export async function GET(request: Request) {
  const auth = await requireApiUser(request);
  if (!auth.ok) return auth.response;
  return NextResponse.json({
    documents: await listAiDocuments(auth.user.id),
  });
}

export async function POST(request: Request) {
  const auth = await requireApiUser(request);
  if (!auth.ok) return auth.response;
  const body = await parseJsonBody<{
    title?: unknown;
    content?: unknown;
    source?: unknown;
  }>(request);
  const title = typeof body?.title === "string" ? body.title.trim() : "";
  const content = typeof body?.content === "string" ? body.content.trim() : "";
  const source = typeof body?.source === "string" ? body.source.trim() : "";
  if (!title || title.length > 160 || !content || content.length > 12000) {
    return apiError(
      400,
      "invalid_request",
      "title (1-160 chars) and content (1-12000 chars) are required.",
    );
  }
  const document = await indexAiDocument(auth.user.id, {
    title,
    content,
    source: source || undefined,
  });
  return NextResponse.json({ document }, { status: 201 });
}
