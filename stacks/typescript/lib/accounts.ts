import "server-only";
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { withSchema } from "./database";

const derivePassword = promisify(scrypt);
export const accountsDb = withSchema([
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'member',
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS account_session_versions (user_id TEXT PRIMARY KEY, version INTEGER NOT NULL)`,
]);

export function passwordIsValid(password: string): boolean {
  return password.length >= 8 && password.length <= 128;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${((await derivePassword(password, salt, 64)) as Buffer).toString("hex")}`;
}

export async function authenticateAccount(email: string, password: string) {
  if (!passwordIsValid(password) || email.length > 254) return null;
  const db = await accountsDb();
  const row = (
    await db.execute({
      sql: "SELECT id, name, role, password_hash FROM users WHERE email = ? AND active = 1",
      args: [email.trim().toLowerCase()],
    })
  ).rows[0];
  const [salt, hash] = String(row?.password_hash ?? "").split(":");
  const actual = (await derivePassword(
    password,
    salt || "0".repeat(32),
    64,
  )) as Buffer;
  const expected = Buffer.from(hash ?? "", "hex");
  if (
    !row ||
    actual.length !== expected.length ||
    !timingSafeEqual(actual, expected)
  ) {
    return null;
  }
  return {
    id: String(row.id),
    name: String(row.name),
    role: row.role === "operator" ? ("operator" as const) : ("member" as const),
  };
}

export async function activeAccount(id: string) {
  const db = await accountsDb();
  const row = (
    await db.execute({
      sql: `SELECT u.email, u.name, u.role, COALESCE(v.version, 0) AS version
          FROM users u LEFT JOIN account_session_versions v ON v.user_id = u.id
          WHERE u.id = ? AND u.active = 1`,
      args: [id],
    })
  ).rows[0];
  if (!row) return null;
  return {
    email: String(row.email),
    name: String(row.name),
    role: row.role === "operator" ? ("operator" as const) : ("member" as const),
    version: Number(row.version),
  };
}
