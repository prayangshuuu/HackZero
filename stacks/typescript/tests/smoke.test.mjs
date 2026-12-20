import assert from "node:assert/strict";
import { test } from "node:test";
import { attachTestServer, baseUrl } from "./server.mjs";

attachTestServer();

test("landing identifies the edition", async () => {
  const response = await fetch(baseUrl);
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /TypeScript \/ Next\.js edition/);
  assert.match(html, /<nav aria-label="Primary"/);
  assert.match(html, /id="features"/);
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
