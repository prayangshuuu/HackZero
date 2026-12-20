import assert from "node:assert/strict";
import { test } from "node:test";
import OpenAI from "openai";
import { providerReply } from "../lib/ai/provider.ts";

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
