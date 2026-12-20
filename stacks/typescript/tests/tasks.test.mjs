import assert from "node:assert/strict";
import { test } from "node:test";
import { attachTestServer, baseUrl } from "./server.mjs";
import { authEnvironment, demoCookie, postForm } from "./auth-support.mjs";
import { databaseEnvironment } from "./database-support.mjs";

attachTestServer(authEnvironment, databaseEnvironment);

test("tasks can be completed and reopened only by the owning session", async () => {
  const owner = await demoCookie();
  const visitor = await demoCookie();
  const path = "/dashboard/tasks";
  const manage = `${path}/manage`;
  const read = async (cookie) =>
    (await fetch(`${baseUrl}${path}`, { headers: { Cookie: cookie } })).text();
  assert.equal(
    (await postForm(manage, owner, { intent: "add", title: " " })).headers.get(
      "location",
    ),
    `${path}?error=title`,
  );
  assert.equal(
    (await postForm(manage, owner, { intent: "add", title: "Demo task" }))
      .status,
    303,
  );
  const id = (await read(owner)).match(
    /name="id" value="([a-f0-9-]{36})"/,
  )?.[1];
  assert.ok(id);
  assert.doesNotMatch(await read(visitor), /Demo task/);
  assert.equal(
    (await postForm(manage, visitor, { intent: "complete", id })).status,
    404,
  );
  assert.equal(
    (await postForm(manage, owner, { intent: "complete", id })).status,
    303,
  );
  assert.match(await read(owner), /Reopen/);
  assert.equal(
    (await postForm(manage, owner, { intent: "reopen", id })).status,
    303,
  );
  assert.match(await read(owner), /Complete/);
  assert.equal(
    (await postForm(manage, owner, { intent: "delete", id })).status,
    303,
  );
  assert.doesNotMatch(await read(owner), /Demo task/);
});
