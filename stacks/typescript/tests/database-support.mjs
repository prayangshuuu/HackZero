import { join } from "node:path";

/** Isolated database settings: a scratch file locally, instance storage in Vercel mode. */
export function databaseEnvironment({ dataDirectory, hosted }) {
  return {
    HACKZERO_DATABASE_URL: "",
    HACKZERO_DATABASE_TOKEN: "",
    HACKZERO_DATABASE_FILE: hosted ? "" : join(dataDirectory, "workspace.db"),
  };
}
