import "server-only";
import { randomUUID } from "node:crypto";
import OpenAI from "openai";
import { withSchema } from "../database";
import { claimProviderRequest } from "./limit";
import { providerRagReply, validateAiUrl, type AiSourceHit } from "./provider";

export type { AiSourceHit };

export interface AiConfigView {
  apiUrl: string;
  model: string;
  hasApiKey: boolean;
  apiKeyPreview: string;
  systemPrompt: string;
  temperature: number;
  maxTokens: number;
  topK: number;
  mode: "provider" | "local";
}

export interface AiDocumentRecord {
  id: string;
  title: string;
  source: string;
  content: string;
  excerpt: string;
  createdAt: string;
}

export interface AiQueryResult {
  answer: string;
  mode: "provider" | "local";
  model: string;
  sources: AiSourceHit[];
}

const DEFAULT_SYSTEM_PROMPT =
  "Answer the query using only the pulled context. Cite source titles when available.";

const ensureAiSchema = withSchema([
  `CREATE TABLE IF NOT EXISTS ai_config (
    owner TEXT PRIMARY KEY,
    api_url TEXT NOT NULL,
    api_key TEXT NOT NULL,
    model TEXT NOT NULL,
    system_prompt TEXT NOT NULL,
    temperature REAL NOT NULL,
    max_tokens INTEGER NOT NULL,
    top_k INTEGER NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS ai_documents (
    id TEXT PRIMARY KEY,
    owner TEXT NOT NULL,
    title TEXT NOT NULL,
    source TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
]);

function maskKey(key: string): string {
  if (!key) return "";
  if (key.length <= 6) return "****";
  return `****${key.slice(-4)}`;
}

function clampNumber(
  value: unknown,
  min: number,
  max: number,
  fallback: number,
) {
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

function envDefaults() {
  return {
    apiUrl: (process.env.AI_API_URL ?? "").trim().replace(/\/+$/, ""),
    apiKey: (process.env.AI_API_KEY ?? process.env.OPENAI_API_KEY ?? "").trim(),
    model: (
      process.env.AI_MODEL ??
      process.env.HACKZERO_OPENAI_MODEL ??
      "local-rag"
    ).trim(),
  };
}

async function readRawAiConfig(owner: string) {
  const db = await ensureAiSchema();
  const res = await db.execute({
    sql: "SELECT api_url, api_key, model, system_prompt, temperature, max_tokens, top_k FROM ai_config WHERE owner = ?",
    args: [owner],
  });
  const env = envDefaults();
  const row = res.rows[0];
  if (!row) {
    return {
      apiUrl: env.apiUrl,
      apiKey: env.apiKey,
      model: env.model || "local-rag",
      systemPrompt: DEFAULT_SYSTEM_PROMPT,
      temperature: 0.2,
      maxTokens: 400,
      topK: 3,
    };
  }
  const apiUrl = String(row.api_url || "") || env.apiUrl;
  const apiKey = String(row.api_key || "") || env.apiKey;
  const model = String(row.model || "") || env.model || "local-rag";
  return {
    apiUrl,
    apiKey,
    model,
    systemPrompt: String(row.system_prompt || DEFAULT_SYSTEM_PROMPT),
    temperature: Number(row.temperature ?? 0.2),
    maxTokens: Number(row.max_tokens ?? 400),
    topK: Number(row.top_k ?? 3),
  };
}

export async function getAiConfig(owner: string): Promise<AiConfigView> {
  const cfg = await readRawAiConfig(owner);
  const hasApiKey = Boolean(cfg.apiKey);
  const mode = cfg.apiUrl && hasApiKey ? "provider" : "local";
  return {
    apiUrl: cfg.apiUrl,
    model: cfg.model,
    hasApiKey,
    apiKeyPreview: maskKey(cfg.apiKey),
    systemPrompt: cfg.systemPrompt,
    temperature: cfg.temperature,
    maxTokens: cfg.maxTokens,
    topK: cfg.topK,
    mode,
  };
}

export async function updateAiConfig(
  owner: string,
  patch: {
    apiUrl?: unknown;
    apiKey?: unknown;
    clearApiKey?: unknown;
    model?: unknown;
    systemPrompt?: unknown;
    temperature?: unknown;
    maxTokens?: unknown;
    topK?: unknown;
  },
): Promise<AiConfigView> {
  const current = await readRawAiConfig(owner);
  const apiUrl =
    patch.apiUrl !== undefined
      ? validateAiUrl(String(patch.apiUrl ?? ""))
      : current.apiUrl;
  let apiKey = current.apiKey;
  if (patch.clearApiKey === true) {
    apiKey = "";
  } else if (typeof patch.apiKey === "string" && patch.apiKey.trim()) {
    apiKey = patch.apiKey.trim().slice(0, 256);
  }
  const model =
    typeof patch.model === "string" && patch.model.trim()
      ? patch.model.trim().slice(0, 120)
      : current.model;
  const systemPrompt =
    typeof patch.systemPrompt === "string" && patch.systemPrompt.trim()
      ? patch.systemPrompt.trim().slice(0, 1000)
      : current.systemPrompt;
  const temperature = clampNumber(patch.temperature, 0, 2, current.temperature);
  const maxTokens = Math.round(
    clampNumber(patch.maxTokens, 64, 4096, current.maxTokens),
  );
  const topK = Math.round(clampNumber(patch.topK, 1, 10, current.topK));
  const db = await ensureAiSchema();
  const now = new Date().toISOString();
  await db.execute({
    sql: `INSERT INTO ai_config (owner, api_url, api_key, model, system_prompt, temperature, max_tokens, top_k, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT (owner) DO UPDATE SET
            api_url = excluded.api_url,
            api_key = excluded.api_key,
            model = excluded.model,
            system_prompt = excluded.system_prompt,
            temperature = excluded.temperature,
            max_tokens = excluded.max_tokens,
            top_k = excluded.top_k,
            updated_at = excluded.updated_at`,
    args: [
      owner,
      apiUrl,
      apiKey,
      model,
      systemPrompt,
      temperature,
      maxTokens,
      topK,
      now,
    ],
  });
  return getAiConfig(owner);
}

export async function listAiDocuments(
  owner: string,
): Promise<AiDocumentRecord[]> {
  const db = await ensureAiSchema();
  const res = await db.execute({
    sql: "SELECT id, title, source, content, created_at FROM ai_documents WHERE owner = ? ORDER BY created_at DESC LIMIT 100",
    args: [owner],
  });
  return res.rows.map((row) => {
    const content = String(row.content);
    return {
      id: String(row.id),
      title: String(row.title),
      source: String(row.source),
      content,
      excerpt: content.slice(0, 180),
      createdAt: String(row.created_at),
    };
  });
}

export async function indexAiDocument(
  owner: string,
  input: { title: string; content: string; source?: string },
): Promise<AiDocumentRecord> {
  const db = await ensureAiSchema();
  const id = randomUUID();
  const title = input.title.trim().slice(0, 160);
  const content = input.content.trim().slice(0, 12000);
  const source = (input.source ?? "manual").trim().slice(0, 160) || "manual";
  const createdAt = new Date().toISOString();
  await db.execute({
    sql: "INSERT INTO ai_documents (id, owner, title, source, content, created_at) VALUES (?, ?, ?, ?, ?, ?)",
    args: [id, owner, title, source, content, createdAt],
  });
  return {
    id,
    title,
    source,
    content,
    excerpt: content.slice(0, 180),
    createdAt,
  };
}

export async function deleteAiDocument(
  owner: string,
  id: string,
): Promise<boolean> {
  const db = await ensureAiSchema();
  const res = await db.execute({
    sql: "DELETE FROM ai_documents WHERE id = ? AND owner = ?",
    args: [id, owner],
  });
  return res.rowsAffected > 0;
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 2);
}

export async function pullRelevantDocuments(
  owner: string,
  query: string,
  topK: number,
): Promise<AiSourceHit[]> {
  const docs = await listAiDocuments(owner);
  const terms = [...new Set(tokenize(query))];
  if (terms.length === 0 || docs.length === 0) return [];
  const scored: AiSourceHit[] = [];
  for (const doc of docs) {
    const titleLower = doc.title.toLowerCase();
    const bodyLower = doc.content.toLowerCase();
    let score = 0;
    for (const term of terms) {
      if (titleLower.includes(term)) score += 2;
      if (bodyLower.includes(term)) score += 1;
    }
    if (score > 0) {
      scored.push({
        id: doc.id,
        title: doc.title,
        source: doc.source,
        score,
        excerpt: doc.content.slice(0, 220),
      });
    }
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, topK);
}

export async function queryAiRag(
  owner: string,
  input: { query: string; topK?: number; systemPrompt?: string },
): Promise<AiQueryResult> {
  const cfg = await readRawAiConfig(owner);
  const topK = Math.round(clampNumber(input.topK, 1, 10, cfg.topK));
  const systemPrompt =
    typeof input.systemPrompt === "string" && input.systemPrompt.trim()
      ? input.systemPrompt.trim().slice(0, 1000)
      : cfg.systemPrompt;
  const sources = await pullRelevantDocuments(owner, input.query, topK);

  if (cfg.apiUrl && cfg.apiKey) {
    const allowed = await claimProviderRequest();
    if (allowed) {
      const client = new OpenAI({
        apiKey: cfg.apiKey,
        baseURL: cfg.apiUrl,
        timeout: 12000,
        maxRetries: 0,
      });
      const answer = await providerRagReply(client, {
        model: cfg.model,
        systemPrompt,
        query: input.query,
        sources,
        temperature: cfg.temperature,
        maxTokens: cfg.maxTokens,
      });
      return { answer, mode: "provider", model: cfg.model, sources };
    }
  }

  const answer =
    sources.length > 0
      ? `Pulled ${sources.length} source(s) for "${input.query}": ` +
        sources.map((s) => `[${s.title}] ${s.excerpt}`).join(" | ")
      : `No indexed documents matched "${input.query}". Index documents first or configure an AI provider URL and key.`;

  return {
    answer,
    mode: "local",
    model: cfg.model || "local-rag",
    sources,
  };
}
