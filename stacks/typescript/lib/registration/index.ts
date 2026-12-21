import "server-only";
import { randomUUID } from "node:crypto";
import { accountsDb, hashPassword, passwordIsValid } from "../accounts";

export interface RegisteredUser {
  id: string;
  email: string;
  name: string;
  role: "member" | "operator";
  active: boolean;
  createdAt: string;
}

export async function registerUser(input: {
  email: string;
  name: string;
  password: string;
}): Promise<{ ok: true; user: RegisteredUser } | { ok: false; error: string }> {
  const email = input.email.trim().toLowerCase();
  const name = input.name.trim().slice(0, 80);
  if (!email || !email.includes("@") || email.length > 254) {
    return { ok: false, error: "Enter a valid email address." };
  }
  if (!name) {
    return { ok: false, error: "Enter your name." };
  }
  if (!passwordIsValid(input.password)) {
    return { ok: false, error: "Password must be 8 to 128 characters." };
  }
  const db = await accountsDb();
  const existing = await db.execute({
    sql: "SELECT id FROM users WHERE email = ? LIMIT 1",
    args: [email],
  });
  if (existing.rows.length > 0) {
    return { ok: false, error: "An account with that email already exists." };
  }
  const id = randomUUID();
  const createdAt = new Date().toISOString();
  const inserted = await db.execute({
    sql: `INSERT INTO users (id, email, name, password_hash, role, active, created_at)
          VALUES (?, ?, ?, ?, 'member', 1, ?) ON CONFLICT(email) DO NOTHING`,
    args: [id, email, name, await hashPassword(input.password), createdAt],
  });
  if (!inserted.rowsAffected)
    return { ok: false, error: "An account with that email already exists." };
  return {
    ok: true,
    user: { id, email, name, role: "member", active: true, createdAt },
  };
}
