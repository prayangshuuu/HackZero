import assert from "node:assert/strict";
import { test } from "node:test";
import OpenAI from "openai";
import { providerRagReply, validateAiUrl } from "../lib/ai/provider.ts";
import { attachTestServer, baseUrl } from "./server.mjs";
import { authEnvironment, demoCookie } from "./auth-support.mjs";
import { databaseEnvironment } from "./database-support.mjs";

attachTestServer(authEnvironment, databaseEnvironment);

async function bearerToken() {
  const res = await fetch(`${baseUrl}/api/v1/auth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ intent: "demo" }),
  });
  assert.equal(res.status, 201);
  const data = await res.json();
  return data.token;
}

test("providerRagReply sends retrieved context through OpenAI-compatible client", async () => {
  const client = new OpenAI({
    apiKey: "fictional-sdk-test",
    baseURL: "https://api.example.invalid/v1",
    maxRetries: 0,
    fetch: async (url, request) => {
      assert.equal(
        String(url),
        "https://api.example.invalid/v1/chat/completions",
      );
      assert.equal(request.method, "POST");
      const payload = JSON.parse(request.body);
      assert.equal(payload.model, "test-model");
      assert.equal(payload.temperature, 0.2);
      assert.equal(payload.max_tokens, 300);
      assert.match(payload.messages[1].content, /IELTS Rubric/);
      return Response.json({
        id: "cmpl-test",
        object: "chat.completion",
        choices: [
          {
            index: 0,
            message: { role: "assistant", content: "Grounded RAG answer" },
            finish_reason: "stop",
          },
        ],
      });
    },
  });
  const reply = await providerRagReply(client, {
    model: "test-model",
    systemPrompt: "Cite sources.",
    query: "How is IELTS writing scored?",
    sources: [
      {
        id: "doc-1",
        title: "IELTS Rubric",
        source: "rubric.md",
        score: 3,
        excerpt: "Band 8 requires cohesive paragraphs.",
      },
    ],
    temperature: 0.2,
    maxTokens: 300,
  });
  assert.equal(reply, "Grounded RAG answer");
});

test("validateAiUrl blocks unsafe non-local HTTP URLs", () => {
  assert.equal(
    validateAiUrl("https://api.openai.com/v1/"),
    "https://api.openai.com/v1",
  );
  assert.equal(
    validateAiUrl("http://localhost:11434/v1"),
    "http://localhost:11434/v1",
  );
  assert.throws(() => validateAiUrl("http://169.254.169.254/latest"));
  assert.throws(() => validateAiUrl("ftp://example.com"));
});

test("AI config, RAG document indexing, pull query, and web page work end to end", async () => {
  const token = await bearerToken();
  const headers = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };

  const cfgRes = await fetch(`${baseUrl}/api/v1/ai/config`, {
    method: "PUT",
    headers,
    body: JSON.stringify({
      apiUrl: "http://localhost:11434/v1",
      model: "llama3.1",
      topK: 2,
      temperature: 0.3,
      maxTokens: 512,
      systemPrompt: "Answer from retrieved docs.",
    }),
  });
  assert.equal(cfgRes.status, 200);
  const cfgData = await cfgRes.json();
  assert.equal(cfgData.config.apiUrl, "http://localhost:11434/v1");
  assert.equal(cfgData.config.model, "llama3.1");
  assert.equal(cfgData.config.mode, "local");

  const badCfg = await fetch(`${baseUrl}/api/v1/ai/config`, {
    method: "PUT",
    headers,
    body: JSON.stringify({ apiUrl: "http://169.254.169.254/v1" }),
  });
  assert.equal(badCfg.status, 400);

  const docRes = await fetch(`${baseUrl}/api/v1/ai/documents`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      title: "IELTS Writing Band 8",
      source: "ielts.md",
      content:
        "Task 2 essays need clear thesis statements, cohesive paragraphs, and accurate lexical resource.",
    }),
  });
  assert.equal(docRes.status, 201);
  const { document } = await docRes.json();

  const queryRes = await fetch(`${baseUrl}/api/v1/ai/query`, {
    method: "POST",
    headers,
    body: JSON.stringify({ query: "What do IELTS Task 2 essays need?" }),
  });
  assert.equal(queryRes.status, 200);
  const queryData = await queryRes.json();
  assert.equal(queryData.mode, "local");
  assert.equal(queryData.sources.length, 1);
  assert.equal(queryData.sources[0].title, "IELTS Writing Band 8");
  assert.match(queryData.answer, /IELTS Writing Band 8/);

  const delRes = await fetch(
    `${baseUrl}/api/v1/ai/documents/${encodeURIComponent(document.id)}`,
    { method: "DELETE", headers },
  );
  assert.equal(delRes.status, 200);

  const cookie = await demoCookie();
  const page = await fetch(`${baseUrl}/dashboard/ai`, {
    headers: { Cookie: cookie },
  });
  assert.equal(page.status, 200);
  assert.match(await page.text(), /AI RAG &amp; Provider/);

  const csrfBlocked = await fetch(`${baseUrl}/dashboard/ai/manage`, {
    method: "POST",
    headers: {
      Cookie: cookie,
      Origin: "https://example.invalid",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ action: "query", query: "hello" }),
  });
  assert.equal(csrfBlocked.status, 403);
});
