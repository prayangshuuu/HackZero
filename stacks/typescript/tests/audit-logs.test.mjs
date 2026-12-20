import assert from "node:assert/strict";
import { test } from "node:test";
import { authEnvironment, operatorToken } from "./auth-support.mjs";
import { databaseEnvironment } from "./database-support.mjs";
import { attachTestServer, baseUrl } from "./server.mjs";

attachTestServer((ctx) => ({
  ...authEnvironment(ctx),
  ...databaseEnvironment(ctx),
}));

test("audit logs API is restricted to admins and lists recorded events", async () => {
  const demo = await (
    await fetch(`${baseUrl}/api/v1/auth/token`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ intent: "demo" }),
    })
  ).json();

  const denied = await fetch(`${baseUrl}/api/v1/audit-logs`, {
    headers: { Authorization: `Bearer ${demo.token}` },
  });
  assert.equal(denied.status, 403);

  const op = await (
    await fetch(`${baseUrl}/api/v1/auth/token`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ intent: "operator", token: operatorToken }),
    })
  ).json();

  const listRes = await fetch(`${baseUrl}/api/v1/audit-logs`, {
    headers: { Authorization: `Bearer ${op.token}` },
  });
  assert.equal(listRes.status, 200);
  const data = await listRes.json();
  assert.ok(Array.isArray(data.logs));

  const missing = await fetch(`${baseUrl}/api/v1/audit-logs/nonexistent`, {
    headers: { Authorization: `Bearer ${op.token}` },
  });
  assert.equal(missing.status, 404);
});
