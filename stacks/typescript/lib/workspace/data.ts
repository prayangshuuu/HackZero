import "server-only";
import { randomUUID } from "node:crypto";
import { database } from "../database";

let schema: Promise<void> | undefined;
const projectsLimit = 50;

async function workspaceDatabase() {
  const db = database();
  schema ??= db
    .batch(
      [
        `CREATE TABLE IF NOT EXISTS workspace_profiles (
      owner TEXT PRIMARY KEY, name TEXT NOT NULL
    )`,
        `CREATE TABLE IF NOT EXISTS workspace_projects (
      owner TEXT NOT NULL, id TEXT NOT NULL, title TEXT NOT NULL,
      PRIMARY KEY (owner, id)
    )`,
      ],
      "write",
    )
    .then(() => undefined)
    .catch((error: unknown) => {
      schema = undefined;
      throw error;
    });
  await schema;
  return db;
}

export async function getWorkspace(owner: string) {
  const db = await workspaceDatabase();
  const [profile, projects] = await db.batch(
    [
      {
        sql: "SELECT name FROM workspace_profiles WHERE owner = ?",
        args: [owner],
      },
      {
        sql: "SELECT id, title FROM workspace_projects WHERE owner = ? ORDER BY title, id LIMIT ?",
        args: [owner, projectsLimit],
      },
    ],
    "read",
  );
  return {
    displayName: String(profile.rows[0]?.name ?? ""),
    projects: projects.rows.map((row) => ({
      id: String(row.id),
      title: String(row.title),
    })),
  };
}

export async function saveProfile(owner: string, name: string) {
  const db = await workspaceDatabase();
  await db.execute({
    sql: `INSERT INTO workspace_profiles (owner, name) VALUES (?, ?)
          ON CONFLICT (owner) DO UPDATE SET name = excluded.name`,
    args: [owner, name],
  });
}

const createProjectSql = `INSERT INTO workspace_projects (owner, id, title)
  SELECT ?, ?, ? WHERE (SELECT COUNT(*) FROM workspace_projects WHERE owner = ?) < ?`;

export async function addProject(owner: string, title: string) {
  const db = await workspaceDatabase();
  const result = await db.execute({
    sql: createProjectSql,
    args: [owner, randomUUID(), title, owner, projectsLimit],
  });
  return result.rowsAffected === 1;
}

export async function renameProject(owner: string, id: string, title: string) {
  const db = await workspaceDatabase();
  const result = await db.execute({
    sql: "UPDATE workspace_projects SET title = ? WHERE owner = ? AND id = ?",
    args: [title, owner, id],
  });
  return result.rowsAffected === 1;
}

export async function deleteProject(owner: string, id: string) {
  const db = await workspaceDatabase();
  const result = await db.execute({
    sql: "DELETE FROM workspace_projects WHERE owner = ? AND id = ?",
    args: [owner, id],
  });
  return result.rowsAffected === 1;
}

export async function seedWorkspace(owner: string) {
  const db = await workspaceDatabase();
  await db.batch(
    [
      {
        sql: "INSERT INTO workspace_profiles (owner, name) VALUES (?, ?) ON CONFLICT (owner) DO NOTHING",
        args: [owner, "Demo maker"],
      },
      {
        sql: createProjectSql + " ON CONFLICT (owner, id) DO NOTHING",
        args: [
          owner,
          "sample-project",
          "Launch checklist",
          owner,
          projectsLimit,
        ],
      },
    ],
    "write",
  );
}
