import assert from "node:assert/strict";
import { test } from "node:test";
import { attachTestServer, baseUrl } from "./server.mjs";
import { authEnvironment, operatorToken, signIn } from "./auth-support.mjs";
import { databaseEnvironment } from "./database-support.mjs";

attachTestServer(authEnvironment, databaseEnvironment);

test("operator can create and list managed users while members get 404", async () => {
  const member = await signIn({ intent: "demo" });
  const mCookie = member.headers.get("set-cookie").split(";")[0];
  const denied = await fetch(`${baseUrl}/dashboard/users`, {
    headers: { Cookie: mCookie },
  });
  const deniedBody = await denied.text();
  assert.ok(
    denied.status === 404 || /404|could not be found/i.test(deniedBody),
  );

  const op = await signIn({ intent: "operator", token: operatorToken });
  const opCookie = op.headers.get("set-cookie").split(";")[0];
  const create = await fetch(`${baseUrl}/dashboard/users/manage`, {
    method: "POST",
    headers: {
      Cookie: opCookie,
      Origin: baseUrl,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      intent: "create",
      name: "Managed User",
      email: `managed-${Date.now()}@example.com`,
      role: "member",
      password: "fictional-user-password",
    }),
    redirect: "manual",
  });
  assert.equal(create.status, 303);
  const page = await (
    await fetch(`${baseUrl}/dashboard/users`, { headers: { Cookie: opCookie } })
  ).text();
  assert.match(page, /Managed User/);
});
