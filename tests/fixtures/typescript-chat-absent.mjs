import assert from "node:assert/strict";
import { test } from "node:test";
import { baseUrl, demoCookie, attachTestServer } from "./server.mjs";

attachTestServer();

test("removed chat routes and navigation are absent for an authenticated member", async () => {
  const headers = { Cookie: await demoCookie() };
  const dashboard = await fetch(`${baseUrl}/dashboard`, { headers });
  assert.equal(dashboard.status, 200);
  assert.doesNotMatch(await dashboard.text(), /\/dashboard\/chat/);
  for (const route of ["/dashboard/chat", "/dashboard/chat/reply"]) {
    assert.equal((await fetch(`${baseUrl}${route}`, { headers })).status, 404);
  }
});
