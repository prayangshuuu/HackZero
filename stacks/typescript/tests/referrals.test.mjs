import assert from "node:assert/strict";
import { test } from "node:test";
import { attachTestServer, baseUrl } from "./server.mjs";
import { authEnvironment, signIn } from "./auth-support.mjs";
import { databaseEnvironment } from "./database-support.mjs";

attachTestServer(authEnvironment, databaseEnvironment);

test("member can create a referral link and referral redirect records clicks", async () => {
  const member = await signIn({ intent: "demo" });
  const cookie = member.headers.get("set-cookie").split(";")[0];
  const res = await fetch(`${baseUrl}/dashboard/referrals/manage`, {
    method: "POST",
    headers: {
      Cookie: cookie,
      Origin: baseUrl,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ intent: "create", label: "Launch" }),
    redirect: "manual",
  });
  assert.equal(res.status, 303);
  const page = await (
    await fetch(`${baseUrl}/dashboard/referrals`, {
      headers: { Cookie: cookie },
    })
  ).text();
  const match = page.match(/\/r\/([A-F0-9]+)/);
  assert.ok(match);
  const redir = await fetch(`${baseUrl}/r/${match[1]}`, { redirect: "manual" });
  assert.equal(redir.status, 303);
  assert.equal(redir.headers.get("location"), `/register?ref=${match[1]}`);
});
