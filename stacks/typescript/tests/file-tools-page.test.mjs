import assert from "node:assert/strict";
import { test } from "node:test";
import { attachTestServer, baseUrl } from "./server.mjs";
import { authEnvironment, demoCookie } from "./auth-support.mjs";

attachTestServer(authEnvironment);

test("file utilities explain browser-only processing", async () => {
  const cookie = await demoCookie();
  const response = await fetch(`${baseUrl}/dashboard/file-tools`, {
    headers: { Cookie: cookie },
  });
  assert.match(await response.text(), /Files stay in this browser/);
});
