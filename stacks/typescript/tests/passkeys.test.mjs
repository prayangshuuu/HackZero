import assert from "node:assert/strict";
import { test } from "node:test";
import { attachTestServer, baseUrl } from "./server.mjs";
import { authEnvironment } from "./auth-support.mjs";
import { databaseEnvironment } from "./database-support.mjs";

attachTestServer(authEnvironment, databaseEnvironment);

test("authenticated member can load passkeys page and request WebAuthn options", async () => {
  const member = await fetch(`${baseUrl}/register/submit`, {
    method: "POST",
    headers: { Origin: baseUrl },
    body: new URLSearchParams({
      email: "passkey@example.test",
      name: "Passkey Member",
      password: "fictional-passkey-password",
    }),
    redirect: "manual",
  });
  assert.equal(member.status, 303);
  const cookie = member.headers.get("set-cookie").split(";")[0];
  const page = await fetch(`${baseUrl}/dashboard/passkeys`, {
    headers: { Cookie: cookie },
  });
  assert.equal(page.status, 200);
  const opts = await fetch(`${baseUrl}/dashboard/passkeys/options`, {
    method: "POST",
    headers: { Cookie: cookie, Origin: baseUrl },
  });
  assert.equal(opts.status, 200);
  const data = await opts.json();
  assert.ok(typeof data.challenge === "string" && data.challenge.length > 10);
});
