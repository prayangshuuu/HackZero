import assert from "node:assert/strict";
import { test } from "node:test";
import { attachTestServer, baseUrl } from "./server.mjs";
import { authEnvironment, demoCookie, postForm } from "./auth-support.mjs";
import { databaseEnvironment } from "./database-support.mjs";

attachTestServer(authEnvironment, databaseEnvironment);

test("workspace profiles, CRUD, samples and object authorization", async () => {
  const owner = await demoCookie();
  const visitor = await demoCookie();
  const path = "/dashboard/workspace";
  const read = async (cookie) =>
    (await fetch(`${baseUrl}${path}`, { headers: { Cookie: cookie } })).text();
  const mutate = (cookie, form, origin) =>
    postForm(`${path}/manage`, cookie, form, origin);

  assert.equal(
    (await mutate(owner, { intent: "save-profile", name: "Ada Demo" })).status,
    303,
  );
  assert.equal(
    (await mutate(owner, { intent: "add-project", title: "Owner project" }))
      .status,
    303,
  );
  const content = await read(owner);
  assert.match(content, /Ada Demo/);
  assert.match(content, /Owner project/);
  const id = content.match(/name="id" value="([a-f0-9-]{36})"/)?.[1];
  assert.ok(id);

  assert.doesNotMatch(await read(visitor), /Ada Demo|Owner project/);
  assert.equal(
    (await mutate(visitor, { intent: "delete-project", id })).status,
    404,
  );
  assert.equal(
    (
      await mutate(visitor, {
        intent: "rename-project",
        id,
        title: "Visitor edit",
      })
    ).status,
    404,
  );
  assert.equal(
    (
      await mutate(
        owner,
        { intent: "delete-project", id },
        "https://example.invalid",
      )
    ).status,
    403,
  );

  const invalid = await mutate(owner, { intent: "add-project", title: "  " });
  assert.equal(invalid.headers.get("location"), `${path}?error=title`);
  assert.equal(
    (
      await mutate(owner, {
        intent: "rename-project",
        id,
        title: "Edited project",
      })
    ).status,
    303,
  );
  assert.match(await read(owner), /Edited project/);
  assert.equal(
    (await mutate(owner, { intent: "delete-project", id })).status,
    303,
  );
  assert.doesNotMatch(await read(owner), /Edited project/);

  for (const attempt of [1, 2]) {
    assert.equal(
      (await mutate(owner, { intent: "seed" })).status,
      303,
      `Seed ${attempt}`,
    );
  }
  const seeded = await read(owner);
  assert.equal(
    (seeded.match(/name="id" value="sample-project"/g) ?? []).length,
    1,
  );
  assert.match(seeded, /Ada Demo/);
});
