import "server-only";
import { accountsDb } from "./accounts";
import { findApiKey } from "./api-keys";
import { apiError } from "./api";
import { maintenanceApplies } from "./maintenance";
import { operatorEnabled, readSession } from "./session";

export interface ApiUser {
  id: string;
  name: string;
  role: "admin" | "user";
}

export type ApiAuthResult =
  | { ok: true; user: ApiUser }
  | { ok: false; response: ReturnType<typeof apiError> };

export async function requireApiUser(
  request: Request,
  requiredRole?: "admin" | "user",
): Promise<ApiAuthResult> {
  const header = request.headers.get("authorization") ?? "";
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  const token = match?.[1]?.trim();
  if (!token) {
    return {
      ok: false,
      response: apiError(401, "unauthorized", "Authentication is required."),
    };
  }
  let session = await readSession(token);
  const key = session ? null : await findApiKey(token);
  if (key) {
    const db = await accountsDb();
    const account = (
      await db.execute({
        sql: "SELECT role FROM users WHERE id = ? AND active = 1",
        args: [key.userId],
      })
    ).rows[0];
    if (account || (key.userId === "operator" && operatorEnabled())) {
      session = {
        id: key.userId,
        role: account?.role === "member" ? "member" : "operator",
      };
      const read = request.method === "GET" || request.method === "HEAD";
      if (!read && key.scopes !== "read,write") {
        return {
          ok: false,
          response: apiError(
            403,
            "forbidden",
            "This key has read access only.",
          ),
        };
      }
    }
  }
  if (!session) {
    return {
      ok: false,
      response: apiError(401, "unauthorized", "Invalid or expired token."),
    };
  }
  const user: ApiUser = {
    id: session.id,
    name:
      session.name ??
      (session.role === "operator" ? "Operator" : "Demo Member"),
    role: session.role === "operator" ? "admin" : "user",
  };
  if (requiredRole && user.role !== requiredRole) {
    return {
      ok: false,
      response: apiError(403, "forbidden", "Admin access is required."),
    };
  }
  if (
    new URL(request.url).pathname !== "/api/v1/auth/token" &&
    (await maintenanceApplies(user.role === "admin"))
  ) {
    const response = apiError(
      503,
      "maintenance",
      "HackZero is undergoing maintenance.",
    );
    response.headers.set("Cache-Control", "no-store");
    return { ok: false, response };
  }
  return { ok: true, user };
}
