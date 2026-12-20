import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { createServer } from "node:net";
import { after, before, test } from "node:test";
import { setTimeout } from "node:timers/promises";

const operatorToken = randomBytes(32).toString("hex");
let server;
let baseUrl;

before(async () => {
  const reservation = createServer().listen(0, "127.0.0.1");
  await once(reservation, "listening");
  const { port } = reservation.address();
  await new Promise((resolve) => reservation.close(resolve));
  baseUrl = `http://127.0.0.1:${port}`;
  server = spawn(
    process.execPath,
    [
      "node_modules/next/dist/bin/next",
      "start",
      "-H",
      "127.0.0.1",
      "-p",
      String(port),
    ],
    {
      stdio: "inherit",
      env: {
        ...process.env,
        HACKZERO_SESSION_KEY: randomBytes(32).toString("hex"),
        HACKZERO_OPERATOR_TOKEN: operatorToken,
        HACKZERO_ORIGIN: baseUrl,
      },
    },
  );
  for (let attempt = 0; attempt < 120; attempt++) {
    if (server.exitCode !== null)
      throw new Error("Next.js exited during startup");
    try {
      const response = await fetch(`${baseUrl}/health`, {
        signal: AbortSignal.timeout(500),
      });
      await response.body?.cancel();
      return;
    } catch {
      await setTimeout(250);
    }
  }
  throw new Error("Next.js did not start");
});

after(async () => {
  if (server && server.exitCode === null && server.signalCode === null) {
    const exited = once(server, "exit");
    server.kill();
    await exited;
  }
});

test("landing identifies the edition", async () => {
  const response = await fetch(baseUrl);
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /TypeScript \/ Next\.js edition/);
  assert.match(html, /<nav aria-label="Primary"/);
  assert.match(html, /id="features"/);
  assert.match(html, /href="\/sign-in"[^>]*>Try the demo/);
  assert.match(html, /href="#main"[^>]*>Skip to content/);
});

test("health exposes only status", async () => {
  const response = await fetch(`${baseUrl}/health`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: "ok" });
});

test("unknown routes and unsupported health methods are rejected", async () => {
  assert.equal((await fetch(`${baseUrl}/unknown`)).status, 404);
  assert.equal(
    (await fetch(`${baseUrl}/health`, { method: "POST" })).status,
    405,
  );
});

function signIn(form, origin = baseUrl) {
  return fetch(`${baseUrl}/auth/session`, {
    method: "POST",
    headers: { Origin: origin },
    body: new URLSearchParams(form),
    redirect: "manual",
  });
}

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
