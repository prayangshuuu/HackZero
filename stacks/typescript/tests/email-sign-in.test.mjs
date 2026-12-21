import assert from "node:assert/strict";
import { test } from "node:test";
import { attachTestServer, baseUrl } from "./server.mjs";
import { authEnvironment } from "./auth-support.mjs";
import { databaseEnvironment } from "./database-support.mjs";

attachTestServer(authEnvironment, databaseEnvironment);

test("email sign-in requests a challenge and rejects invalid codes", async () => {
  const reqRes = await fetch(`${baseUrl}/sign-in/code/submit`, {
    method: "POST",
    headers: {
      Origin: baseUrl,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      intent: "request",
      email: "nobody@example.com",
    }),
    redirect: "manual",
  });
  assert.equal(reqRes.status, 303);
  const loc = reqRes.headers.get("location") ?? "";
  assert.match(loc, /^\/sign-in\/code\?challenge=/);

  const challenge = new URL(loc, baseUrl).searchParams.get("challenge") ?? "";
  const badRes = await fetch(`${baseUrl}/sign-in/code/submit`, {
    method: "POST",
    headers: {
      Origin: baseUrl,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      intent: "verify",
      email: "nobody@example.com",
      challenge,
      code: "000000",
    }),
    redirect: "manual",
  });
  assert.equal(badRes.status, 303);
  assert.match(badRes.headers.get("location") ?? "", /error=/);
});
