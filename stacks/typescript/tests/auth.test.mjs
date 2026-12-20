import assert from "node:assert/strict";
import { test } from "node:test";
import { attachTestServer, baseUrl } from "./server.mjs";
import { authEnvironment, operatorToken, signIn } from "./auth-support.mjs";

attachTestServer(authEnvironment);

test("landing and header link to the demo and dashboard", async () => {
  const html = await (await fetch(baseUrl)).text();
  assert.match(html, /href="\/sign-in"[^>]*>Try the demo/);
  assert.match(html, /href="\/dashboard"[^>]*>Dashboard/);
});

test("anonymous visitors are redirected from dashboard routes", async () => {
  for (const path of ["/dashboard", "/dashboard/admin"]) {
    const response = await fetch(`${baseUrl}${path}`, { redirect: "manual" });
    assert.equal(response.status, 307);
    assert.equal(
      new URL(response.headers.get("location"), baseUrl).pathname,
      "/sign-in",
    );
  }
});

test("member sessions enter their dashboard and cannot access the operator view", async () => {
  const response = await signIn({ intent: "demo" });
  assert.equal(response.status, 303);
  assert.equal(response.headers.get("location"), "/dashboard");
  const session = response.headers.get("set-cookie");
  assert.match(session, /HttpOnly/i);
  assert.match(session, /SameSite=lax/i);
  const cookie = session.split(";")[0];
  const headers = { Cookie: cookie };
  assert.match(
    await (await fetch(`${baseUrl}/dashboard`, { headers })).text(),
    /Demo workspace/,
  );
  assert.equal(
    (await fetch(`${baseUrl}/dashboard/admin`, { headers })).status,
    404,
  );
  const signedOut = await fetch(`${baseUrl}/auth/session`, {
    method: "POST",
    headers: { ...headers, Origin: baseUrl },
    body: new URLSearchParams({ intent: "sign-out" }),
    redirect: "manual",
  });
  assert.equal(signedOut.status, 303);
  assert.match(signedOut.headers.get("set-cookie"), /Max-Age=0/i);
});

test("only the configured operator token grants operator access", async () => {
  const denied = await signIn({ intent: "operator", token: "invalid" });
  assert.equal(denied.headers.get("location"), "/sign-in?error=credentials");
  assert.equal(denied.headers.get("set-cookie"), null);
  const accepted = await signIn({ intent: "operator", token: operatorToken });
  const cookie = accepted.headers.get("set-cookie").split(";")[0];
  const response = await fetch(`${baseUrl}/dashboard/admin`, {
    headers: { Cookie: cookie },
  });
  assert.equal(response.status, 200);
  assert.match(await response.text(), /Operator dashboard/);
});

test("cross-origin sign-in is rejected", async () => {
  const response = await signIn({ intent: "demo" }, "https://example.invalid");
  assert.equal(response.status, 403);
  assert.equal(response.headers.get("set-cookie"), null);
});
