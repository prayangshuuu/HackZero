import "server-only";
import OpenAI from "openai";

export interface AiSourceHit {
  id: string;
  title: string;
  source: string;
  score: number;
  excerpt: string;
}

export function validateAiUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, "");
  if (!trimmed) return "";
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error("Invalid AI API URL.");
  }
  const isHttps = parsed.protocol === "https:";
  const isLocalHttp =
    parsed.protocol === "http:" &&
    (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1");
  if (!isHttps && !isLocalHttp) {
    throw new Error(
      "AI API URL must use https:// or http://localhost / http://127.0.0.1.",
    );
  }
  return parsed.toString().replace(/\/+$/, "");
}

export async function providerRagReply(
  client: OpenAI,
  params: {
    model: string;
    systemPrompt: string;
    query: string;
    sources: AiSourceHit[];
    temperature: number;
    maxTokens: number;
  },
): Promise<string> {
  const contextBlock =
    params.sources.length > 0
      ? params.sources
          .map((s, i) => `[${i + 1}] ${s.title} (${s.source}):\n${s.excerpt}`)
          .join("\n\n")
      : "No indexed documents matched the query.";
  const completion = await client.chat.completions.create({
    model: params.model,
    temperature: params.temperature,
    max_tokens: params.maxTokens,
    messages: [
      { role: "system", content: params.systemPrompt },
      {
        role: "user",
        content: `Context:\n${contextBlock}\n\nQuery: ${params.query}`,
      },
    ],
  });
  const text = completion.choices[0]?.message?.content?.trim();
  if (!text) throw new Error("No text returned by AI provider.");
  return text;
}
