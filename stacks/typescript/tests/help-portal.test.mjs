import assert from "node:assert/strict";
import { test } from "node:test";
import { attachTestServer, baseUrl } from "./server.mjs";
import { authEnvironment, operatorToken, signIn } from "./auth-support.mjs";
import { databaseEnvironment } from "./database-support.mjs";

attachTestServer(authEnvironment, databaseEnvironment);

test("operator publishes help article and public help portal displays it", async () => {
  const op = await signIn({ intent: "operator", token: operatorToken });
  const opCookie = op.headers.get("set-cookie").split(";")[0];
  const res = await fetch(`${baseUrl}/dashboard/help/manage`, {
    method: "POST",
    headers: {
      Cookie: opCookie,
      Origin: baseUrl,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      intent: "create",
      title: "Getting started guide",
      category: "Guides",
      body: "Use hackzero new to scaffold an app.",
      published: "1",
    }),
    redirect: "manual",
  });
  assert.equal(res.status, 303);
  const html = await (await fetch(`${baseUrl}/help`)).text();
  assert.match(html, /Getting started guide/);
});
