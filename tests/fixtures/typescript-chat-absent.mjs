import assert from "node:assert/strict";
import { test } from "node:test";
import { attachTestServer, baseUrl } from "./server.mjs";
import { authEnvironment, demoCookie } from "./auth-support.mjs";
import { databaseEnvironment } from "./database-support.mjs";

attachTestServer(authEnvironment, databaseEnvironment);

test("removed ai routes and navigation are absent for an authenticated member", async () => {
  const headers = { Cookie: await demoCookie() };
  const dashboard = await fetch(`${baseUrl}/dashboard`, { headers });
  assert.equal(dashboard.status, 200);
  assert.doesNotMatch(await dashboard.text(), /\/dashboard\/ai/);
  for (const route of ["/dashboard/ai", "/dashboard/ai/manage"]) {
    assert.equal((await fetch(`${baseUrl}${route}`, { headers })).status, 404);
  }
});
