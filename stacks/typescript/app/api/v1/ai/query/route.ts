import { NextResponse } from "next/server";
import { apiError, parseJsonBody } from "../../../../../lib/api";
import { requireApiUser } from "../../../../../lib/api-auth";
import { queryAiRag } from "../../../../../lib/ai/rag";

export async function POST(request: Request) {
  const auth = await requireApiUser(request);
  if (!auth.ok) return auth.response;
  const body = await parseJsonBody<{
    query?: unknown;
    topK?: unknown;
    systemPrompt?: unknown;
  }>(request);
  const query = typeof body?.query === "string" ? body.query.trim() : "";
  if (!query || query.length > 1000) {
    return apiError(
      400,
      "invalid_request",
      "query must be 1 to 1000 characters.",
    );
  }
  const topK = typeof body?.topK === "number" ? body.topK : undefined;
  const systemPrompt =
    typeof body?.systemPrompt === "string" ? body.systemPrompt : undefined;
  try {
    const result = await queryAiRag(auth.user.id, {
      query,
      topK,
      systemPrompt,
    });
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "AI query failed.";
    return apiError(502, "invalid_request", message);
  }
}
