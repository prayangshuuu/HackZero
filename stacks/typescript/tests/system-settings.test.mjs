import assert from "node:assert/strict";
import { test } from "node:test";
import { authEnvironment, operatorToken } from "./auth-support.mjs";
import { databaseEnvironment } from "./database-support.mjs";
import { attachTestServer, baseUrl } from "./server.mjs";

attachTestServer((ctx) => ({
  ...authEnvironment(ctx),
  ...databaseEnvironment(ctx),
}));

test("system settings API allows authenticated read and admin-only updates", async () => {
  const demo = await (
    await fetch(`${baseUrl}/api/v1/auth/token`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ intent: "demo" }),
    })
  ).json();

  const readRes = await fetch(`${baseUrl}/api/v1/settings`, {
    headers: { Authorization: `Bearer ${demo.token}` },
  });
  assert.equal(readRes.status, 200);
  const readData = await readRes.json();
  assert.equal(readData.settings.appName, "HackZero");

  const denied = await fetch(`${baseUrl}/api/v1/settings`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${demo.token}`,
    },
    body: JSON.stringify({ appName: "Hacked" }),
  });
  assert.equal(denied.status, 403);

  const op = await (
    await fetch(`${baseUrl}/api/v1/auth/token`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ intent: "operator", token: operatorToken }),
    })
  ).json();

  const updated = await fetch(`${baseUrl}/api/v1/settings`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${op.token}`,
    },
    body: JSON.stringify({
      appName: "HackZero Pro",
      maintenanceMode: true,
      integrations: { webhooksEnabled: true },
    }),
  });
  assert.equal(updated.status, 200);
  const updatedData = await updated.json();
  assert.equal(updatedData.settings.appName, "HackZero Pro");
  assert.equal(updatedData.settings.maintenanceMode, true);
  assert.equal(updatedData.settings.integrations.webhooksEnabled, true);
});
