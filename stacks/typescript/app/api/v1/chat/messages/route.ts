import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { apiError, parseJsonBody } from "../../../../../lib/api";
import { requireApiUser } from "../../../../../lib/api-auth";
import { withSchema } from "../../../../../lib/database";

const ensureChatSchema = withSchema([
  `CREATE TABLE IF NOT EXISTS api_chat_messages (
    id TEXT PRIMARY KEY,
    owner TEXT NOT NULL,
    role TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
]);

export async function GET(request: Request) {
  const auth = await requireApiUser(request);
  if (!auth.ok) return auth.response;
  const db = await ensureChatSchema();
  const res = await db.execute({
    sql: "SELECT id, role, content, created_at FROM api_chat_messages WHERE owner = ? ORDER BY created_at ASC LIMIT 50",
    args: [auth.user.id],
  });
  return NextResponse.json({
    messages: res.rows.map((r) => ({
      id: String(r.id),
      role: String(r.role),
      content: String(r.content),
      createdAt: String(r.created_at),
    })),
  });
}

export async function POST(request: Request) {
  const auth = await requireApiUser(request);
  if (!auth.ok) return auth.response;
  const body = await parseJsonBody<{ content?: unknown }>(request);
  const content = typeof body?.content === "string" ? body.content.trim() : "";
  if (!content || content.length > 1000) {
    return apiError(
      400,
      "invalid_request",
      "content must be 1 to 1000 characters.",
    );
  }
  const db = await ensureChatSchema();
  const now = new Date().toISOString();
  const userMsg = {
    id: randomUUID(),
    role: "user",
    content,
    createdAt: now,
  };
  const replyText = `Local assistant (${auth.user.role}): received "${content.slice(0, 120)}".`;
  const replyMsg = {
    id: randomUUID(),
    role: "assistant",
    content: replyText,
    createdAt: new Date(Date.now() + 1).toISOString(),
  };
  await db.batch(
    [
      {
        sql: "INSERT INTO api_chat_messages (id, owner, role, content, created_at) VALUES (?, ?, ?, ?, ?)",
        args: [
          userMsg.id,
          auth.user.id,
          userMsg.role,
          userMsg.content,
          userMsg.createdAt,
        ],
      },
      {
        sql: "INSERT INTO api_chat_messages (id, owner, role, content, created_at) VALUES (?, ?, ?, ?, ?)",
        args: [
          replyMsg.id,
          auth.user.id,
          replyMsg.role,
          replyMsg.content,
          replyMsg.createdAt,
        ],
      },
    ],
    "write",
  );
  return NextResponse.json(
    { message: userMsg, reply: replyMsg },
    { status: 201 },
  );
}
