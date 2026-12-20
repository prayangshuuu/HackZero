import assert from "node:assert/strict";
import { test } from "node:test";
import { authEnvironment, demoCookie, postForm } from "./auth-support.mjs";
import { databaseEnvironment } from "./database-support.mjs";
import { attachTestServer, baseUrl } from "./server.mjs";

attachTestServer(authEnvironment, databaseEnvironment);

test("members can edit their own display names from the account profile", async () => {
  const owner = await demoCookie();
  const visitor = await demoCookie();
  const path = "/dashboard/profile";
  const read = async (cookie) =>
    (await fetch(`${baseUrl}${path}`, { headers: { Cookie: cookie } })).text();

  assert.equal(
    (await postForm(`${path}/manage`, owner, { name: "Ada Demo" })).status,
    303,
  );
  assert.match(await read(owner), /value="Ada Demo"/);
  assert.doesNotMatch(await read(visitor), /Ada Demo/);

  const invalid = await postForm(`${path}/manage`, owner, { name: "  " });
  assert.equal(invalid.headers.get("location"), `${path}?error=name`);

  const crossOrigin = await postForm(
    `${path}/manage`,
    owner,
    { name: "Replacement name" },
    "https://example.invalid",
  );
  assert.equal(crossOrigin.status, 403);
  assert.match(await read(owner), /value="Ada Demo"/);
});
