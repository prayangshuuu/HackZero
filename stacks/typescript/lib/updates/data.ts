import "server-only";
import { randomUUID } from "node:crypto";
import { withSchema } from "../database";

export const fileLimit = 256 * 1024;

const updatesDatabase = withSchema([
  `CREATE TABLE IF NOT EXISTS workspace_files (
    owner TEXT NOT NULL, id TEXT NOT NULL, name TEXT NOT NULL, content BLOB NOT NULL,
    PRIMARY KEY (owner, id)
  )`,
  `CREATE TABLE IF NOT EXISTS workspace_updates (
    owner TEXT NOT NULL, id TEXT NOT NULL, kind TEXT NOT NULL, message TEXT NOT NULL,
    seen INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (owner, id)
  )`,
  `CREATE TRIGGER IF NOT EXISTS workspace_file_added AFTER INSERT ON workspace_files
    BEGIN
      INSERT INTO workspace_updates (owner, id, kind, message)
        VALUES (NEW.owner, NEW.id, 'Uploaded', NEW.name);
    END`,
  `CREATE TRIGGER IF NOT EXISTS workspace_updates_limit AFTER INSERT ON workspace_updates
    BEGIN
      DELETE FROM workspace_updates WHERE owner = NEW.owner AND rowid IN (
        SELECT rowid FROM workspace_updates WHERE owner = NEW.owner
          ORDER BY rowid DESC LIMIT -1 OFFSET 30
      );
    END`,
]);

export async function getUpdates(owner: string) {
  const db = await updatesDatabase();
  const [files, updates] = await db.batch(
    [
      {
        sql: "SELECT id, name FROM workspace_files WHERE owner = ? ORDER BY rowid DESC",
        args: [owner],
      },
      {
        sql: "SELECT id, kind, message, seen FROM workspace_updates WHERE owner = ? ORDER BY rowid DESC",
        args: [owner],
      },
    ],
    "read",
  );
  return {
    files: files.rows.map((row) => ({
      id: String(row.id),
      name: String(row.name),
    })),
    updates: updates.rows.map((row) => ({
      id: String(row.id),
      kind: String(row.kind),
      message: String(row.message),
      seen: row.seen === 1,
    })),
  };
}

export async function uploadFile(owner: string, file: File) {
  const db = await updatesDatabase();
  const safeName = file.name
    .replace(/[^A-Za-z0-9._ -]/g, "_")
    .trim()
    .slice(0, 100);
  const name = /^\.*$/.test(safeName) ? "download" : safeName;
  const result = await db.execute({
    sql: `INSERT INTO workspace_files (owner, id, name, content)
      SELECT ?, ?, ?, ? WHERE (SELECT COUNT(*) FROM workspace_files WHERE owner = ?) < 10`,
    args: [owner, randomUUID(), name, await file.arrayBuffer(), owner],
  });
  return result.rowsAffected === 1;
}

export async function getFile(owner: string, id: string) {
  const db = await updatesDatabase();
  const result = await db.execute({
    sql: "SELECT name, content FROM workspace_files WHERE owner = ? AND id = ?",
    args: [owner, id],
  });
  const row = result.rows[0];
  return row && row.content instanceof ArrayBuffer
    ? { name: String(row.name), content: row.content }
    : null;
}

export async function deleteFile(owner: string, id: string) {
  const db = await updatesDatabase();
  const result = await db.execute({
    sql: "DELETE FROM workspace_files WHERE owner = ? AND id = ?",
    args: [owner, id],
  });
  return result.rowsAffected === 1;
}

export async function markRead(owner: string) {
  const db = await updatesDatabase();
  await db.execute({
    sql: "UPDATE workspace_updates SET seen = 1 WHERE owner = ?",
    args: [owner],
  });
}

export async function addUpdate(owner: string, kind: string, message: string) {
  const db = await updatesDatabase();
  await db.execute({
    sql: "INSERT INTO workspace_updates (owner, id, kind, message) VALUES (?, ?, ?, ?)",
    args: [owner, randomUUID(), kind, message],
  });
}
