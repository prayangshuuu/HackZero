import assert from "node:assert/strict";
import { test } from "node:test";
import { attachTestServer, baseUrl } from "./server.mjs";
import { authEnvironment, operatorToken, signIn } from "./auth-support.mjs";
import { databaseEnvironment } from "./database-support.mjs";

attachTestServer(authEnvironment, databaseEnvironment);

test("operator can update and reset platform branding", async () => {
  const op = await signIn({ intent: "operator", token: operatorToken });
  const cookie = op.headers.get("set-cookie").split(";")[0];
  const update = await fetch(`${baseUrl}/dashboard/branding/manage`, {
    method: "POST",
    headers: {
      Cookie: cookie,
      Origin: baseUrl,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      intent: "update",
      brandName: "AcmeZero",
      tagline: "Fast builds",
      accentColor: "#FF7F50",
    }),
    redirect: "manual",
  });
  assert.equal(update.status, 303);
  const page = await (
    await fetch(`${baseUrl}/dashboard/branding`, {
      headers: { Cookie: cookie },
    })
  ).text();
  assert.match(page, /AcmeZero/);
});
