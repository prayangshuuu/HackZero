import "server-only";
import { randomUUID } from "node:crypto";
import { withSchema } from "../database";

const ensureHelp = withSchema([
  `CREATE TABLE IF NOT EXISTS help_articles (
    id TEXT PRIMARY KEY,
    slug TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'General',
    body TEXT NOT NULL,
    published INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
]);

export interface HelpArticle {
  id: string;
  slug: string;
  title: string;
  category: string;
  body: string;
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

function rowToArticle(row: Record<string, unknown>): HelpArticle {
  return {
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    category: String(row.category),
    body: String(row.body),
    published: Number(row.published) === 1,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function slugify(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 64);
  return base || `article-${randomUUID().slice(0, 8)}`;
}

export async function listHelpArticles(
  includeDrafts: boolean,
): Promise<HelpArticle[]> {
  const db = await ensureHelp();
  const res = await db.execute(
    includeDrafts
      ? "SELECT * FROM help_articles ORDER BY updated_at DESC LIMIT 100"
      : "SELECT * FROM help_articles WHERE published = 1 ORDER BY updated_at DESC LIMIT 100",
  );
  return res.rows.map((r) => rowToArticle(r as Record<string, unknown>));
}

export async function getHelpArticle(id: string): Promise<HelpArticle | null> {
  const db = await ensureHelp();
  const res = await db.execute({
    sql: "SELECT * FROM help_articles WHERE id = ? LIMIT 1",
    args: [id],
  });
  return res.rows[0]
    ? rowToArticle(res.rows[0] as Record<string, unknown>)
    : null;
}

export async function createHelpArticle(input: {
  title: string;
  category?: string;
  body: string;
  published?: boolean;
}): Promise<HelpArticle> {
  const title = input.title.trim().slice(0, 140);
  const body = input.body.trim();
  if (!title || !body) throw new Error("Title and body are required.");
  const category =
    (input.category || "General").trim().slice(0, 60) || "General";
  const published = input.published ?? true;
  const id = randomUUID();
  const slug = `${slugify(title)}-${id.slice(0, 6)}`;
  const now = new Date().toISOString();
  const db = await ensureHelp();
  await db.execute({
    sql: `INSERT INTO help_articles (id, slug, title, category, body, published, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [id, slug, title, category, body, published ? 1 : 0, now, now],
  });
  return {
    id,
    slug,
    title,
    category,
    body,
    published,
    createdAt: now,
    updatedAt: now,
  };
}

export async function updateHelpArticle(
  id: string,
  patch: {
    title?: string;
    category?: string;
    body?: string;
    published?: boolean;
  },
): Promise<HelpArticle | null> {
  const existing = await getHelpArticle(id);
  if (!existing) return null;
  const now = new Date().toISOString();
  const db = await ensureHelp();
  await db.execute({
    sql: `UPDATE help_articles SET title = ?, category = ?, body = ?, published = ?, updated_at = ?
          WHERE id = ?`,
    args: [
      patch.title?.trim().slice(0, 140) || existing.title,
      patch.category?.trim().slice(0, 60) || existing.category,
      patch.body?.trim() || existing.body,
      (patch.published ?? existing.published) ? 1 : 0,
      now,
      id,
    ],
  });
  return getHelpArticle(id);
}

export async function deleteHelpArticle(id: string): Promise<boolean> {
  const db = await ensureHelp();
  const res = await db.execute({
    sql: "DELETE FROM help_articles WHERE id = ?",
    args: [id],
  });
  return (res.rowsAffected ?? 0) > 0;
}
