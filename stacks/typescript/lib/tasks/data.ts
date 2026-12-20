import "server-only";
import { randomUUID } from "node:crypto";
import { withSchema } from "../database";

const tasksDatabase = withSchema([
  `CREATE TABLE IF NOT EXISTS workspace_tasks (
    owner TEXT NOT NULL, id TEXT NOT NULL, title TEXT NOT NULL,
    done INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (owner, id)
  )`,
]);

export async function getTasks(owner: string) {
  const db = await tasksDatabase();
  const result = await db.execute({
    sql: "SELECT id, title, done FROM workspace_tasks WHERE owner = ? ORDER BY done, rowid DESC",
    args: [owner],
  });
  return result.rows.map((row) => ({
    id: String(row.id),
    title: String(row.title),
    done: row.done === 1,
  }));
}

export async function addTask(owner: string, title: string) {
  const db = await tasksDatabase();
  const result = await db.execute({
    sql: `INSERT INTO workspace_tasks (owner, id, title)
          SELECT ?, ?, ? WHERE (SELECT COUNT(*) FROM workspace_tasks WHERE owner = ?) < 50`,
    args: [owner, randomUUID(), title, owner],
  });
  return result.rowsAffected === 1;
}

export async function setTaskState(owner: string, id: string, done: boolean) {
  const db = await tasksDatabase();
  const result = await db.execute({
    sql: "UPDATE workspace_tasks SET done = ? WHERE owner = ? AND id = ?",
    args: [Number(done), owner, id],
  });
  return result.rowsAffected === 1;
}

export async function deleteTask(owner: string, id: string) {
  const db = await tasksDatabase();
  const result = await db.execute({
    sql: "DELETE FROM workspace_tasks WHERE owner = ? AND id = ?",
    args: [owner, id],
  });
  return result.rowsAffected === 1;
}
