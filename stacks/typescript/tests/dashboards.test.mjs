import assert from "node:assert/strict";
import { test } from "node:test";
import { authEnvironment, operatorToken } from "./auth-support.mjs";
import { databaseEnvironment } from "./database-support.mjs";
import { attachTestServer, baseUrl } from "./server.mjs";

attachTestServer((ctx) => ({
  ...authEnvironment(ctx),
  ...databaseEnvironment(ctx),
}));

test("role-based dashboards API enforces user and admin roles", async () => {
  const demoRes = await fetch(`${baseUrl}/api/v1/auth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ intent: "demo" }),
  });
  assert.equal(demoRes.status, 201);
  const demo = await demoRes.json();
  assert.equal(demo.user.role, "user");

  const userDash = await fetch(`${baseUrl}/api/v1/dashboards/user`, {
    headers: { Authorization: `Bearer ${demo.token}` },
  });
  assert.equal(userDash.status, 200);
  const userPayload = await userDash.json();
  assert.equal(userPayload.role, "user");

  const forbiddenAdmin = await fetch(`${baseUrl}/api/v1/dashboards/admin`, {
    headers: { Authorization: `Bearer ${demo.token}` },
  });
  assert.equal(forbiddenAdmin.status, 403);

  const opRes = await fetch(`${baseUrl}/api/v1/auth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ intent: "operator", token: operatorToken }),
  });
  assert.equal(opRes.status, 201);
  const op = await opRes.json();
  assert.equal(op.user.role, "admin");

  const adminDash = await fetch(`${baseUrl}/api/v1/dashboards/admin`, {
    headers: { Authorization: `Bearer ${op.token}` },
  });
  assert.equal(adminDash.status, 200);
  const adminPayload = await adminDash.json();
  assert.equal(adminPayload.role, "admin");
  assert.equal(typeof adminPayload.queues.open, "number");
});
