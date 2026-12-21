import assert from "node:assert/strict";
import { test } from "node:test";
import { attachTestServer, baseUrl } from "./server.mjs";
import { authEnvironment, operatorToken, signIn } from "./auth-support.mjs";

import { databaseEnvironment } from "./database-support.mjs";

attachTestServer(authEnvironment, databaseEnvironment);

async function bearer(body) {
  const response = await fetch(`${baseUrl}/api/v1/auth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  assert.equal(response.status, 201);
  return `Bearer ${(await response.json()).token}`;
}

async function sessionCookie(body) {
  const response = await signIn(body);
  return response.headers.get("set-cookie").split(";")[0];
}

test("maintenance pauses members while staff can restore system defaults", async () => {
  const admin = await bearer({ intent: "operator", token: operatorToken });
  const member = await bearer({ intent: "demo" });
  const adminCookie = await sessionCookie({
    intent: "operator",
    token: operatorToken,
  });
  const memberCookie = await sessionCookie({ intent: "demo" });
  const update = await fetch(`${baseUrl}/api/v1/settings`, {
    method: "PATCH",
    headers: { Authorization: admin, "Content-Type": "application/json" },
    body: JSON.stringify({ appName: "Temporary", maintenanceMode: true }),
  });
  assert.equal(update.status, 200);
  const dashboard = await fetch(`${baseUrl}/dashboard`, {
    headers: { Cookie: memberCookie },
  });
  assert.equal(dashboard.status, 503);
  assert.equal(dashboard.headers.get("cache-control"), "no-store");
  const api = await fetch(`${baseUrl}/api/v1/me`, {
    headers: { Authorization: member },
  });
  assert.equal(api.status, 503);
  assert.equal((await api.json()).error.code, "maintenance");
  assert.equal(
    (
      await fetch(`${baseUrl}/api/v1/auth/token`, {
        method: "DELETE",
        headers: { Authorization: member },
      })
    ).status,
    204,
  );
  assert.equal(
    (await fetch(`${baseUrl}/api/v1/me`, { headers: { Authorization: admin } }))
      .status,
    200,
  );
  assert.equal((await fetch(`${baseUrl}/health`)).status, 200);
  const reset = await fetch(`${baseUrl}/dashboard/settings/manage`, {
    method: "POST",
    headers: { Cookie: adminCookie, Origin: baseUrl },
    body: new URLSearchParams({ intent: "reset" }),
    redirect: "manual",
  });
  assert.equal(reset.status, 303);
  const recovered = await fetch(`${baseUrl}/api/v1/settings`, {
    headers: { Authorization: member },
  });
  assert.equal(recovered.status, 200);
  assert.equal((await recovered.json()).settings.appName, "HackZero");
});
