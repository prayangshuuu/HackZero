import "server-only";
import { withSchema } from "./database";

// Keep the original table so existing display names are still readable.
const profileDatabase = withSchema([
  `CREATE TABLE IF NOT EXISTS workspace_profiles (
    owner TEXT PRIMARY KEY, name TEXT NOT NULL
  )`,
]);

export async function getDisplayName(owner: string) {
  const db = await profileDatabase();
  const { rows } = await db.execute({
    sql: "SELECT name FROM workspace_profiles WHERE owner = ?",
    args: [owner],
  });

  return String(rows[0]?.name ?? "");
}

export async function saveDisplayName(owner: string, name: string) {
  const db = await profileDatabase();
  await db.execute({
    sql: `INSERT INTO workspace_profiles (owner, name) VALUES (?, ?)
          ON CONFLICT (owner) DO UPDATE SET name = excluded.name`,
    args: [owner, name],
  });
}
