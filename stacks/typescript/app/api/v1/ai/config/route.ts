import { NextResponse } from "next/server";
import { apiError, parseJsonBody } from "../../../../../lib/api";
import { requireApiUser } from "../../../../../lib/api-auth";
import { getAiConfig, updateAiConfig } from "../../../../../lib/ai/rag";

export async function GET(request: Request) {
  const auth = await requireApiUser(request);
  if (!auth.ok) return auth.response;
  return NextResponse.json({ config: await getAiConfig(auth.user.id) });
}

export async function PUT(request: Request) {
  const auth = await requireApiUser(request);
  if (!auth.ok) return auth.response;
  const body = await parseJsonBody<{
    apiUrl?: unknown;
    apiKey?: unknown;
    clearApiKey?: unknown;
    model?: unknown;
    systemPrompt?: unknown;
    temperature?: unknown;
    maxTokens?: unknown;
    topK?: unknown;
  }>(request);
  if (!body) {
    return apiError(400, "invalid_request", "Expected a JSON object.");
  }
  try {
    const config = await updateAiConfig(auth.user.id, body);
    return NextResponse.json({ config });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Invalid AI configuration.";
    return apiError(400, "invalid_request", message);
  }
}
