import assert from "node:assert/strict";
import { test } from "node:test";
import { attachTestServer, baseUrl } from "./server.mjs";
import { authEnvironment, demoCookie, postForm } from "./auth-support.mjs";
import { databaseEnvironment } from "./database-support.mjs";

attachTestServer(authEnvironment, databaseEnvironment);

test("analytics reports counts for the current workspace", async () => {
  const owner = await demoCookie();
  const visitor = await demoCookie();
  await postForm("/dashboard/workspace/manage", owner, { intent: "seed" });
  const read = async (cookie) =>
    (
      await fetch(`${baseUrl}/dashboard/analytics`, {
        headers: { Cookie: cookie },
      })
    ).text();
  assert.match(await read(owner), /Projects<\/h2><p[^>]*>1<\/p>/);
  assert.match(await read(visitor), /Projects<\/h2><p[^>]*>0<\/p>/);
});
