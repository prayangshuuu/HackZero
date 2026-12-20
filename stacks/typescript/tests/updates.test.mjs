import assert from "node:assert/strict";
import { test } from "node:test";
import { attachTestServer, baseUrl } from "./server.mjs";
import { authEnvironment, demoCookie, postForm } from "./auth-support.mjs";
import { databaseEnvironment } from "./database-support.mjs";

attachTestServer(authEnvironment, databaseEnvironment);

test("files remain private and previews appear in the notification inbox", async () => {
  const owner = await demoCookie();
  const visitor = await demoCookie();
  const path = "/dashboard/updates";
  const manage = `${path}/manage`;
  const read = async (cookie) =>
    (await fetch(`${baseUrl}${path}`, { headers: { Cookie: cookie } })).text();

  const body = new FormData();
  body.append("intent", "upload");
  body.append("file", new File(["Private content"], "notes.txt"));
  const upload = await fetch(`${baseUrl}${manage}`, {
    method: "POST",
    headers: { Cookie: owner, Origin: baseUrl },
    body,
    redirect: "manual",
  });
  assert.equal(upload.status, 303);

  const page = await read(owner);
  const id = page.match(
    /href="\/dashboard\/updates\/files\/([a-f0-9-]{36})"/,
  )?.[1];
  assert.ok(id);
  assert.match(page, /Uploaded<\/strong>/);
  assert.doesNotMatch(await read(visitor), /notes.txt/);
  const stored = `${baseUrl}${path}/files/${id}`;
  assert.equal(
    (await fetch(stored, { headers: { Cookie: visitor } })).status,
    404,
  );
  const download = await fetch(stored, { headers: { Cookie: owner } });
  assert.equal(
    download.headers.get("content-disposition"),
    'attachment; filename="notes.txt"',
  );
  assert.equal(await download.text(), "Private content");
  assert.equal(
    (await postForm(manage, visitor, { intent: "delete", id })).status,
    404,
  );
  assert.equal(
    (await postForm(manage, owner, { intent: "delete", id })).status,
    303,
  );
  assert.equal(
    (await fetch(stored, { headers: { Cookie: owner } })).status,
    404,
  );

  assert.equal(
    (
      await postForm(manage, owner, {
        intent: "preview",
        message: "Test preview",
      })
    ).status,
    303,
  );
  assert.equal(
    (
      await postForm(manage, visitor, {
        intent: "deliver",
        message: "Test preview",
      })
    ).status,
    403,
  );
  assert.match(await read(owner), /Test preview/);
  assert.doesNotMatch(await read(visitor), /Test preview/);
  assert.equal(
    (await postForm(manage, owner, { intent: "mark-read" })).status,
    303,
  );
  assert.doesNotMatch(await read(owner), /Mark all read/);
});
