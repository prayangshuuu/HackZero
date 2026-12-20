import "server-only";
import OpenAI from "openai";

export type ChatTurn = { role: "user" | "assistant"; content: string };

export function localReply(turns: ChatTurn[]) {
  const message = turns.at(-1)?.content.toLowerCase() ?? "";
  if (/test|debug|verify/.test(message)) {
    return "Write one smoke test for the main flow, one for invalid input, and one for denied access. Run those before changing the implementation.";
  }
  if (/pitch|demo|present/.test(message)) {
    return "Open with the problem, show one end-to-end workflow, then explain what you measured. Keep your demo data small enough to reset quickly.";
  }
  return "Pick the smallest user workflow you can finish today. Write its acceptance checks, build it end to end, then add one improvement after the baseline works.";
}

export function providerEnabled() {
  return Boolean(
    process.env.OPENAI_API_KEY && process.env.HACKZERO_OPENAI_MODEL,
  );
}

export async function providerReply(
  client: OpenAI,
  model: string,
  turns: ChatTurn[],
) {
  const result = await client.responses.create({
    model,
    input: turns,
    instructions:
      "You help plan small software projects. Give concise, practical answers.",
    max_output_tokens: 400,
    store: false,
  });
  const text = result.output_text?.trim();
  if (!text) throw new Error("No text returned by provider");
  return text;
}

export function configuredReply(turns: ChatTurn[]) {
  const apiKey = process.env.OPENAI_API_KEY;
  const model = process.env.HACKZERO_OPENAI_MODEL;
  if (!model || !apiKey) throw new Error("The chat provider is not configured");
  return providerReply(
    new OpenAI({ apiKey, timeout: 12000, maxRetries: 0 }),
    model,
    turns,
  );
}
