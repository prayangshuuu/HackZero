import assert from "node:assert/strict";
import { test } from "node:test";
import OpenAI from "openai";
import { providerReply } from "../lib/ai/provider.ts";
import { attachTestServer, baseUrl } from "./server.mjs";
import { authEnvironment, demoCookie } from "./auth-support.mjs";
import { databaseEnvironment } from "./database-support.mjs";

attachTestServer(authEnvironment, databaseEnvironment);

test("OpenAI adapter uses bounded Responses calls through its configured client", async () => {
  const client = new OpenAI({
    apiKey: "fictional-sdk-test",
    maxRetries: 0,
    fetch: async (url, request) => {
      assert.equal(String(url), "https://api.openai.com/v1/responses");
      assert.equal(request.method, "POST");
      const payload = JSON.parse(request.body);
      assert.equal(payload.model, "test-model");
      assert.equal(payload.store, false);
      assert.equal(payload.max_output_tokens, 400);
      assert.deepEqual(payload.input, [
        { role: "user", content: "Plan a demo" },
      ]);
      return Response.json({
        object: "response",
        output: [
          {
            type: "message",
            content: [{ type: "output_text", text: "Mocked reply" }],
          },
        ],
      });
    },
  });
  assert.equal(
    await providerReply(client, "test-model", [
      { role: "user", content: "Plan a demo" },
    ]),
    "Mocked reply",
  );
});

test("local chat works without a provider and denies provider requests from members", async () => {
  const cookie = await demoCookie();
  const request = (mode, content, origin = baseUrl) =>
    fetch(`${baseUrl}/dashboard/chat/reply`, {
      method: "POST",
      headers: {
        Cookie: cookie,
        Origin: origin,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ mode, turns: [{ role: "user", content }] }),
      redirect: "manual",
    });
  const page = await fetch(`${baseUrl}/dashboard/chat`, {
    headers: { Cookie: cookie },
  });
  assert.match(await page.text(), /Workspace chat/);
  const demo = await request("local", "How should I test this?");
  assert.equal(demo.status, 200);
  assert.match((await demo.json()).reply, /smoke test/);
  assert.equal((await request("provider", "Send to provider")).status, 403);
  assert.equal((await request("local", " ".repeat(50))).status, 400);
  assert.equal(
    (await request("local", "Hello", "https://example.invalid")).status,
    403,
  );
});
