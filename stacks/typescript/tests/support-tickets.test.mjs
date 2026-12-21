import assert from "node:assert/strict";
import { test } from "node:test";
import { authEnvironment, operatorToken } from "./auth-support.mjs";
import { databaseEnvironment } from "./database-support.mjs";
import { attachTestServer, baseUrl } from "./server.mjs";

attachTestServer((ctx) => ({
  ...authEnvironment(ctx),
  ...databaseEnvironment(ctx),
}));

test("support tickets API enforces ownership and allows staff queue assignment", async () => {
  const demo1 = await (
    await fetch(`${baseUrl}/api/v1/auth/token`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ intent: "demo" }),
    })
  ).json();
  const demo2 = await (
    await fetch(`${baseUrl}/api/v1/auth/token`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ intent: "demo" }),
    })
  ).json();

  const createdRes = await fetch(`${baseUrl}/api/v1/support-tickets`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${demo1.token}`,
    },
    body: JSON.stringify({
      subject: "Need API help",
      description: "Bearer token question",
      priority: "high",
    }),
  });
  assert.equal(createdRes.status, 201);
  const { ticket } = await createdRes.json();
  assert.equal(ticket.status, "open");

  const otherRead = await fetch(
    `${baseUrl}/api/v1/support-tickets/${ticket.id}`,
    { headers: { Authorization: `Bearer ${demo2.token}` } },
  );
  assert.equal(otherRead.status, 403);

  const memberAssign = await fetch(
    `${baseUrl}/api/v1/support-tickets/${ticket.id}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${demo1.token}`,
      },
      body: JSON.stringify({ status: "closed" }),
    },
  );
  assert.equal(memberAssign.status, 403);

  const op = await (
    await fetch(`${baseUrl}/api/v1/auth/token`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ intent: "operator", token: operatorToken }),
    })
  ).json();

  const assignedRes = await fetch(
    `${baseUrl}/api/v1/support-tickets/${ticket.id}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${op.token}`,
      },
      body: JSON.stringify({
        status: "in_progress",
        assignedToId: op.user.id,
        assignedToName: "Operator",
        staffNotes: "Investigating",
      }),
    },
  );
  assert.equal(assignedRes.status, 200);
  const updated = await assignedRes.json();
  assert.equal(updated.ticket.status, "in_progress");
  assert.equal(updated.ticket.assignedToName, "Operator");
  const path = `${baseUrl}/api/v1/support-tickets/${ticket.id}`;
  assert.equal(
    (
      await fetch(path, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${demo2.token}` },
      })
    ).status,
    403,
  );
  assert.equal(
    (
      await fetch(path, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${demo1.token}` },
      })
    ).status,
    204,
  );
  assert.equal(
    (await fetch(path, { headers: { Authorization: `Bearer ${demo1.token}` } }))
      .status,
    404,
  );
});
