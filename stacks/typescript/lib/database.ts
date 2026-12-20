import "server-only";
import { createClient, type Client } from "@libsql/client";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

let client: Client | undefined;

export function database() {
  if (!client) {
    const remote = process.env.HACKZERO_DATABASE_URL;
    const file =
      process.env.HACKZERO_DATABASE_FILE ||
      (process.env.VERCEL === "1"
        ? join(tmpdir(), "hackzero-demo.db")
        : ".hackzero.db");
    if (remote && !["https:", "libsql:"].includes(new URL(remote).protocol)) {
      throw new Error("HACKZERO_DATABASE_URL must use HTTPS or libSQL");
    }
    client = createClient({
      url: remote || pathToFileURL(resolve(file)).href,
      authToken: remote ? process.env.HACKZERO_DATABASE_TOKEN : undefined,
      intMode: "number",
    });
  }
  return client;
}

export function withSchema(statements: string[]) {
  let initialized: Promise<unknown> | undefined;
  return async () => {
    const db = database();
    initialized ??= db.batch(statements, "write").catch((error: unknown) => {
      initialized = undefined;
      throw error;
    });
    await initialized;
    return db;
  };
}
