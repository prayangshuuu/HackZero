import { NextResponse } from "next/server";
import { isSameOrigin } from "../../../../lib/form-request";
import { getSession } from "../../../../lib/session";
import {
  deleteAiDocument,
  getAiConfig,
  indexAiDocument,
  listAiDocuments,
  queryAiRag,
  updateAiConfig,
} from "../../../../lib/ai/rag";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const action = String(body.action ?? "");
  if (action === "config") {
    try {
      const config = await updateAiConfig(session.id, {
        apiUrl: body.apiUrl,
        apiKey: body.apiKey,
        clearApiKey: body.clearApiKey,
        model: body.model,
        systemPrompt: body.systemPrompt,
        temperature: body.temperature,
        maxTokens: body.maxTokens,
        topK: body.topK,
      });
      return NextResponse.json({ config });
    } catch (error) {
      return NextResponse.json(
        { error: error instanceof Error ? error.message : "Invalid config" },
        { status: 400 },
      );
    }
  }
  if (action === "index") {
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const content = typeof body.content === "string" ? body.content.trim() : "";
    const source = typeof body.source === "string" ? body.source.trim() : "";
    if (!title || !content) {
      return NextResponse.json(
        { error: "Title and content are required." },
        { status: 400 },
      );
    }
    const document = await indexAiDocument(session.id, {
      title,
      content,
      source: source || undefined,
    });
    return NextResponse.json({
      document,
      documents: await listAiDocuments(session.id),
    });
  }
  if (action === "delete") {
    const id = typeof body.id === "string" ? body.id : "";
    const deleted = await deleteAiDocument(session.id, id);
    if (!deleted) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({
      deleted: true,
      documents: await listAiDocuments(session.id),
    });
  }
  if (action === "query") {
    const query = typeof body.query === "string" ? body.query.trim() : "";
    if (!query) {
      return NextResponse.json(
        { error: "Query is required." },
        { status: 400 },
      );
    }
    const result = await queryAiRag(session.id, {
      query,
      topK: typeof body.topK === "number" ? body.topK : undefined,
      systemPrompt:
        typeof body.systemPrompt === "string" ? body.systemPrompt : undefined,
    });
    return NextResponse.json({
      ...result,
      config: await getAiConfig(session.id),
    });
  }
  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
