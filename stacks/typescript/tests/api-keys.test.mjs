import assert from "node:assert/strict";
import { test } from "node:test";
import { attachTestServer, baseUrl } from "./server.mjs";
import { authEnvironment, operatorToken, signIn } from "./auth-support.mjs";
import { databaseEnvironment } from "./database-support.mjs";

attachTestServer(authEnvironment, databaseEnvironment);

test("staff can issue and use a read-only API key without putting it in a URL", async () => {
  const member = await signIn({ intent: "operator", token: operatorToken });
  const cookie = member.headers.get("set-cookie").split(";")[0];
  const res = await fetch(`${baseUrl}/dashboard/api-keys/manage`, {
    method: "POST",
    headers: {
      Cookie: cookie,
      Origin: baseUrl,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      intent: "create",
      name: "CI Key",
      scopes: "read",
    }),
    redirect: "manual",
  });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("cache-control"), "no-store");
  assert.equal(res.headers.get("location"), null);
  const key = (await res.text()).match(/hz_[a-f0-9]{48}/)?.[0];
  assert.ok(key);
  const headers = {
    Authorization: `Bearer ${key}`,
    "Content-Type": "application/json",
  };
  assert.equal((await fetch(`${baseUrl}/api/v1/me`, { headers })).status, 200);
  assert.equal(
    (await fetch(`${baseUrl}/api/v1/auth/token`, { method: "DELETE", headers }))
      .status,
    403,
  );
  const list = await (
    await fetch(`${baseUrl}/dashboard/api-keys`, {
      headers: { Cookie: cookie },
    })
  ).text();
  assert.match(list, /CI Key/);
  assert.ok(!list.includes(key));
});
