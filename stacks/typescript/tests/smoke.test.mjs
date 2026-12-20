import assert from "node:assert/strict";
import { test } from "node:test";
import {
  baseUrl,
  demoCookie,
  operatorToken,
  signIn,
  attachTestServer,
} from "./server.mjs";

attachTestServer();

test("landing identifies the edition", async () => {
  const response = await fetch(baseUrl);
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /TypeScript \/ Next\.js edition/);
  assert.match(html, /<nav aria-label="Primary"/);
  assert.match(html, /id="features"/);
  assert.match(html, /href="\/sign-in"[^>]*>Try the demo/);
  assert.match(html, /href="#main"[^>]*>Skip to content/);
});

test("health exposes only status", async () => {
  const response = await fetch(`${baseUrl}/health`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: "ok" });
});

test("unknown routes and unsupported health methods are rejected", async () => {
  assert.equal((await fetch(`${baseUrl}/unknown`)).status, 404);
  assert.equal(
    (await fetch(`${baseUrl}/health`, { method: "POST" })).status,
    405,
  );
});

test("anonymous visitors are redirected from dashboard routes", async () => {
  for (const path of ["/dashboard", "/dashboard/admin"]) {
    const response = await fetch(`${baseUrl}${path}`, { redirect: "manual" });
    assert.equal(response.status, 307);
    assert.equal(
      new URL(response.headers.get("location"), baseUrl).pathname,
      "/sign-in",
    );
  }
});

test("member sessions enter their dashboard and cannot access the operator view", async () => {
  const response = await signIn({ intent: "demo" });
  assert.equal(response.status, 303);
  assert.equal(response.headers.get("location"), "/dashboard");
  const session = response.headers.get("set-cookie");
  assert.match(session, /HttpOnly/i);
  assert.match(session, /SameSite=lax/i);
  const cookie = session.split(";")[0];
  const headers = { Cookie: cookie };
  assert.match(
    await (await fetch(`${baseUrl}/dashboard`, { headers })).text(),
    /Demo workspace/,
  );
  assert.equal(
    (await fetch(`${baseUrl}/dashboard/admin`, { headers })).status,
    404,
  );
  const signedOut = await fetch(`${baseUrl}/auth/session`, {
    method: "POST",
    headers: { ...headers, Origin: baseUrl },
    body: new URLSearchParams({ intent: "sign-out" }),
    redirect: "manual",
  });
  assert.equal(signedOut.status, 303);
  assert.match(signedOut.headers.get("set-cookie"), /Max-Age=0/i);
});

test("only the configured operator token grants operator access", async () => {
  const denied = await signIn({ intent: "operator", token: "invalid" });
  assert.equal(denied.headers.get("location"), "/sign-in?error=credentials");
  assert.equal(denied.headers.get("set-cookie"), null);
  const accepted = await signIn({ intent: "operator", token: operatorToken });
  const cookie = accepted.headers.get("set-cookie").split(";")[0];
  const response = await fetch(`${baseUrl}/dashboard/admin`, {
    headers: { Cookie: cookie },
  });
  assert.equal(response.status, 200);
  assert.match(await response.text(), /Operator dashboard/);
});

test("cross-origin sign-in is rejected", async () => {
  const response = await signIn({ intent: "demo" }, "https://example.invalid");
  assert.equal(response.status, 403);
  assert.equal(response.headers.get("set-cookie"), null);
});

function postForm(path, cookie, form, origin = baseUrl) {
  return fetch(`${baseUrl}${path}`, {
    method: "POST",
    headers: { Cookie: cookie, Origin: origin },
    body: new URLSearchParams(form),
    redirect: "manual",
  });
}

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

test("maps require valid and explicit coordinates before loading an external frame", async () => {
  const cookie = await demoCookie();
  const read = async (query = "") =>
    (
      await fetch(`${baseUrl}/dashboard/maps${query}`, {
        headers: { Cookie: cookie },
      })
    ).text();
  assert.doesNotMatch(await read(), /<iframe/);
  assert.match(await read("?latitude=90&longitude=15"), /Enter valid latitude/);
  assert.match(
    await read("?latitude=3.139&longitude=101.6869"),
    /<iframe[^>]*src="https:\/\/www\.openstreetmap\.org\/export\/embed\.html/,
  );
});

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

test("file utilities explain browser-only processing", async () => {
  const cookie = await demoCookie();
  const response = await fetch(`${baseUrl}/dashboard/file-tools`, {
    headers: { Cookie: cookie },
  });
  assert.match(await response.text(), /Files stay in this browser/);
});
