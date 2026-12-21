import "server-only";
import { randomUUID } from "node:crypto";
import { accountsDb, hashPassword, passwordIsValid } from "../accounts";

export interface ManagedUser {
  id: string;
  email: string;
  name: string;
  role: "member" | "operator";
  active: boolean;
  createdAt: string;
}

function rowToUser(row: Record<string, unknown>): ManagedUser {
  return {
    id: String(row.id),
    email: String(row.email),
    name: String(row.name),
    role: row.role === "operator" ? "operator" : "member",
    active: Number(row.active) === 1,
    createdAt: String(row.created_at),
  };
}

export async function listManagedUsers(): Promise<ManagedUser[]> {
  const db = await accountsDb();
  const res = await db.execute(
    "SELECT id, email, name, role, active, created_at FROM users ORDER BY created_at DESC LIMIT 100",
  );
  return res.rows.map((r) => rowToUser(r as Record<string, unknown>));
}

export async function getManagedUser(id: string): Promise<ManagedUser | null> {
  const db = await accountsDb();
  const res = await db.execute({
    sql: "SELECT id, email, name, role, active, created_at FROM users WHERE id = ? LIMIT 1",
    args: [id],
  });
  return res.rows[0] ? rowToUser(res.rows[0] as Record<string, unknown>) : null;
}

export async function createManagedUser(input: {
  email: string;
  name: string;
  role?: "member" | "operator";
  password: string;
}): Promise<ManagedUser> {
  const email = input.email.trim().toLowerCase();
  const name = input.name.trim().slice(0, 80);
  if (!email || !email.includes("@")) {
    throw new Error("Valid email is required.");
  }
  if (!name) {
    throw new Error("Name is required.");
  }
  const role = input.role === "operator" ? "operator" : "member";
  if (!passwordIsValid(input.password))
    throw new Error("Password must be 8 to 128 characters.");
  const hash = await hashPassword(input.password);
  const id = randomUUID();
  const createdAt = new Date().toISOString();
  const db = await accountsDb();
  await db.execute({
    sql: `INSERT INTO users (id, email, name, password_hash, role, active, created_at)
          VALUES (?, ?, ?, ?, ?, 1, ?)`,
    args: [id, email, name, hash, role, createdAt],
  });
  return { id, email, name, role, active: true, createdAt };
}

export async function updateManagedUser(
  id: string,
  patch: { name?: string; role?: "member" | "operator"; active?: boolean },
): Promise<ManagedUser | null> {
  const existing = await getManagedUser(id);
  if (!existing) return null;
  const name =
    patch.name !== undefined ? patch.name.trim().slice(0, 80) : existing.name;
  const role =
    patch.role === "operator" || patch.role === "member"
      ? patch.role
      : existing.role;
  const active = patch.active !== undefined ? patch.active : existing.active;
  const db = await accountsDb();
  await db.execute({
    sql: "UPDATE users SET name = ?, role = ?, active = ? WHERE id = ?",
    args: [name || existing.name, role, active ? 1 : 0, id],
  });
  return getManagedUser(id);
}

export async function deleteManagedUser(id: string): Promise<boolean> {
  const db = await accountsDb();
  const res = await db.execute({
    sql: "DELETE FROM users WHERE id = ?",
    args: [id],
  });
  return (res.rowsAffected ?? 0) > 0;
}
