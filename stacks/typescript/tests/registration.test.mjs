import assert from "node:assert/strict";
import { test } from "node:test";
import { attachTestServer, baseUrl } from "./server.mjs";
import { authEnvironment, signIn } from "./auth-support.mjs";
import { databaseEnvironment } from "./database-support.mjs";

attachTestServer(authEnvironment, databaseEnvironment);

test("member can register a new account and enter dashboard", async () => {
  const email = `reg-${Date.now()}@example.com`;
  const res = await fetch(`${baseUrl}/register/submit`, {
    method: "POST",
    headers: {
      Origin: baseUrl,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      name: "New Member",
      email,
      password: "StrongPassword123!",
    }),
    redirect: "manual",
  });
  assert.equal(res.status, 303);
  assert.equal(res.headers.get("location"), "/dashboard");
  assert.match(res.headers.get("set-cookie") ?? "", /hackzero_session=/);
  const rejected = await signIn({
    intent: "password",
    email,
    password: "wrong-password",
  });
  assert.equal(rejected.headers.get("location"), "/sign-in?error=credentials");
  const signedIn = await signIn({
    intent: "password",
    email,
    password: "StrongPassword123!",
  });
  assert.equal(signedIn.headers.get("location"), "/dashboard");
  const token = await fetch(`${baseUrl}/api/v1/auth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      intent: "password",
      login: email,
      password: "StrongPassword123!",
    }),
  });
  assert.equal(token.status, 201);
  const payload = await token.json();
  assert.equal(payload.user.name, "New Member");
  const me = await fetch(`${baseUrl}/api/v1/me`, {
    headers: { Authorization: `Bearer ${payload.token}` },
  });
  assert.equal(me.status, 200);
  assert.equal((await me.json()).user.name, "New Member");
});
