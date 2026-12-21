import "server-only";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { withSchema } from "../database";

const ensureKeys = withSchema([
  `CREATE TABLE IF NOT EXISTS api_keys (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    name TEXT NOT NULL,
    prefix TEXT NOT NULL,
    key_hash TEXT NOT NULL,
    scopes TEXT NOT NULL DEFAULT 'read',
    created_at TEXT NOT NULL,
    revoked_at TEXT
  )`,
]);

export interface ApiKeyRecord {
  id: string;
  userId: string;
  name: string;
  prefix: string;
  scopes: string;
  createdAt: string;
  revokedAt: string | null;
}

function rowToKey(row: Record<string, unknown>): ApiKeyRecord {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    name: String(row.name),
    prefix: String(row.prefix),
    scopes: String(row.scopes),
    createdAt: String(row.created_at),
    revokedAt: row.revoked_at ? String(row.revoked_at) : null,
  };
}

export async function listApiKeys(userId: string): Promise<ApiKeyRecord[]> {
  const db = await ensureKeys();
  const res = await db.execute({
    sql: "SELECT id, user_id, name, prefix, scopes, created_at, revoked_at FROM api_keys WHERE user_id = ? ORDER BY created_at DESC LIMIT 50",
    args: [userId],
  });
  return res.rows.map((r) => rowToKey(r as Record<string, unknown>));
}

export async function createApiKey(input: {
  userId: string;
  name: string;
  scopes?: string;
}): Promise<{ record: ApiKeyRecord; secret: string }> {
  const name = input.name.trim().slice(0, 80);
  if (!name) throw new Error("Key name is required.");
  const scopes = input.scopes === "read,write" ? "read,write" : "read";
  const id = randomUUID();
  const secret = `hz_${randomBytes(24).toString("hex")}`;
  const prefix = secret.slice(0, 12);
  const hash = createHash("sha256").update(secret).digest("hex");
  const createdAt = new Date().toISOString();
  const db = await ensureKeys();
  await db.execute({
    sql: `INSERT INTO api_keys (id, user_id, name, prefix, key_hash, scopes, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?)`,
    args: [id, input.userId, name, prefix, hash, scopes, createdAt],
  });
  return {
    record: {
      id,
      userId: input.userId,
      name,
      prefix,
      scopes,
      createdAt,
      revokedAt: null,
    },
    secret,
  };
}

export async function revokeApiKey(
  id: string,
  userId: string,
): Promise<boolean> {
  const db = await ensureKeys();
  const res = await db.execute({
    sql: "UPDATE api_keys SET revoked_at = ? WHERE id = ? AND user_id = ? AND revoked_at IS NULL",
    args: [new Date().toISOString(), id, userId],
  });
  return (res.rowsAffected ?? 0) > 0;
}

export async function findApiKey(secret: string): Promise<ApiKeyRecord | null> {
  if (!/^hz_[a-f0-9]{48}$/.test(secret)) return null;
  const db = await ensureKeys();
  const result = await db.execute({
    sql: "SELECT * FROM api_keys WHERE key_hash = ? AND revoked_at IS NULL",
    args: [createHash("sha256").update(secret).digest("hex")],
  });
  return result.rows[0] ? rowToKey(result.rows[0]) : null;
}

export async function renameApiKey(
  id: string,
  userId: string,
  requestedName: string,
) {
  const name = requestedName.trim().slice(0, 80);
  if (!name) return false;
  const db = await ensureKeys();
  const result = await db.execute({
    sql: "UPDATE api_keys SET name = ? WHERE id = ? AND user_id = ? AND revoked_at IS NULL",
    args: [name, id, userId],
  });
  return result.rowsAffected === 1;
}
