import assert from "node:assert/strict";
import { test } from "node:test";
import { attachTestServer, baseUrl } from "./server.mjs";
import { authEnvironment, demoCookie } from "./auth-support.mjs";
import { databaseEnvironment } from "./database-support.mjs";

attachTestServer(authEnvironment, databaseEnvironment);

async function bearerToken() {
  const res = await fetch(`${baseUrl}/api/v1/auth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ intent: "demo" }),
  });
  assert.equal(res.status, 201);
  return (await res.json()).token;
}

test("billing API lists plans, updates subscription, and scopes invoices to owner", async () => {
  const token = await bearerToken();
  const otherToken = await bearerToken();
  const headers = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };

  const plansRes = await fetch(`${baseUrl}/api/v1/billing/plans`, { headers });
  assert.equal(plansRes.status, 200);
  const { plans } = await plansRes.json();
  assert.equal(plans.length, 3);

  const subRes = await fetch(`${baseUrl}/api/v1/billing/subscription`, {
    method: "POST",
    headers,
    body: JSON.stringify({ planId: "pro" }),
  });
  assert.equal(subRes.status, 201);
  const { subscription, invoice } = await subRes.json();
  assert.equal(subscription.planId, "pro");
  assert.equal(invoice.planId, "pro");

  const listRes = await fetch(`${baseUrl}/api/v1/billing/invoices`, {
    headers,
  });
  assert.equal(listRes.status, 200);
  assert.equal((await listRes.json()).invoices.length, 1);

  const ownInv = await fetch(
    `${baseUrl}/api/v1/billing/invoices/${encodeURIComponent(invoice.id)}`,
    { headers },
  );
  assert.equal(ownInv.status, 200);

  const foreignInv = await fetch(
    `${baseUrl}/api/v1/billing/invoices/${encodeURIComponent(invoice.id)}`,
    { headers: { Authorization: `Bearer ${otherToken}` } },
  );
  assert.equal(foreignInv.status, 404);

  const cookie = await demoCookie();
  const page = await fetch(`${baseUrl}/dashboard/billing`, {
    headers: { Cookie: cookie },
  });
  assert.equal(page.status, 200);
  assert.match(await page.text(), /Billing &amp; Plans/);
});
