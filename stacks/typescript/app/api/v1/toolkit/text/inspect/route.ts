import { NextResponse } from "next/server";
import { apiError, parseJsonBody } from "../../../../../../lib/api";
import { requireApiUser } from "../../../../../../lib/api-auth";

export async function POST(request: Request) {
  const auth = await requireApiUser(request);
  if (!auth.ok) return auth.response;
  const body = await parseJsonBody<{ text?: unknown }>(request);
  if (typeof body?.text !== "string") {
    return apiError(400, "invalid_request", "text string is required.");
  }
  const text = body.text;
  const lines = text === "" ? 0 : text.split(/\r?\n/).length;
  const words = text.trim() === "" ? 0 : text.trim().split(/\s+/).length;
  return NextResponse.json({
    characters: text.length,
    words,
    lines,
  });
}
