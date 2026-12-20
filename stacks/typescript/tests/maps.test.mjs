import assert from "node:assert/strict";
import { test } from "node:test";
import { attachTestServer, baseUrl } from "./server.mjs";
import { authEnvironment, demoCookie } from "./auth-support.mjs";

attachTestServer(authEnvironment);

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
