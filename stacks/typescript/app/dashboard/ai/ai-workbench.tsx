"use client";

import { useState } from "react";
import { ActionButton, Panel } from "../../../components/ui";
import type {
  AiConfigView,
  AiDocumentRecord,
  AiQueryResult,
} from "../../../lib/ai/rag";

const inputClass =
  "w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100";

export function AiWorkbench({
  initialConfig,
  initialDocuments,
}: {
  initialConfig: AiConfigView;
  initialDocuments: AiDocumentRecord[];
}) {
  const [config, setConfig] = useState<AiConfigView>(initialConfig);
  const [apiUrl, setApiUrl] = useState(initialConfig.apiUrl);
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState(initialConfig.model);
  const [systemPrompt, setSystemPrompt] = useState(initialConfig.systemPrompt);
  const [topK, setTopK] = useState(String(initialConfig.topK));
  const [temperature, setTemperature] = useState(
    String(initialConfig.temperature),
  );
  const [maxTokens, setMaxTokens] = useState(String(initialConfig.maxTokens));

  const [documents, setDocuments] =
    useState<AiDocumentRecord[]>(initialDocuments);
  const [docTitle, setDocTitle] = useState("");
  const [docSource, setDocSource] = useState("");
  const [docContent, setDocContent] = useState("");

  const [query, setQuery] = useState("");
  const [result, setResult] = useState<AiQueryResult | null>(null);
  const [status, setStatus] = useState<string>("");
  const [busy, setBusy] = useState(false);

  async function postManage(payload: Record<string, unknown>) {
    setBusy(true);
    setStatus("");
    try {
      const res = await fetch("/dashboard/ai/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus(String(data.error ?? "Request failed."));
        return null;
      }
      return data;
    } finally {
      setBusy(false);
    }
  }

  async function saveConfig(event: React.FormEvent) {
    event.preventDefault();
    const data = await postManage({
      action: "config",
      apiUrl,
      apiKey: apiKey || undefined,
      model,
      systemPrompt,
      topK: Number(topK),
      temperature: Number(temperature),
      maxTokens: Number(maxTokens),
    });
    if (data?.config) {
      setConfig(data.config);
      setApiKey("");
      setStatus(`Saved AI config (${data.config.mode} mode).`);
    }
  }

  async function addDocument(event: React.FormEvent) {
    event.preventDefault();
    const data = await postManage({
      action: "index",
      title: docTitle,
      source: docSource,
      content: docContent,
    });
    if (data?.documents) {
      setDocuments(data.documents);
      setDocTitle("");
      setDocSource("");
      setDocContent("");
      setStatus("Indexed document into RAG store.");
    }
  }

  async function removeDocument(id: string) {
    const data = await postManage({ action: "delete", id });
    if (data?.documents) {
      setDocuments(data.documents);
      setStatus("Removed document from RAG store.");
    }
  }

  async function runQuery(event: React.FormEvent) {
    event.preventDefault();
    const data = await postManage({
      action: "query",
      query,
      topK: Number(topK),
      systemPrompt,
    });
    if (data?.answer) {
      setResult(data);
    }
  }

  return (
    <div className="grid gap-6">
      {status && (
        <p className="rounded border px-3 py-2 text-sm" role="status">
          {status}
        </p>
      )}

      <Panel title="Provider & RAG Experimentation Config">
        <p className="text-sm opacity-80">
          Mode: <strong>{config.mode}</strong> | Key:{" "}
          {config.hasApiKey ? config.apiKeyPreview : "not set (local RAG)"}
        </p>
        <form className="grid gap-3" onSubmit={saveConfig}>
          <label className="grid gap-1 text-sm">
            <span>Provider API URL (OpenAI-compatible)</span>
            <input
              className={inputClass}
              placeholder="https://api.openai.com/v1 or http://localhost:11434/v1"
              value={apiUrl}
              onChange={(e) => setApiUrl(e.target.value)}
            />
          </label>
          <label className="grid gap-1 text-sm">
            <span>API Key (leave blank to keep existing)</span>
            <input
              className={inputClass}
              type="password"
              placeholder="sk-..."
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="grid gap-1 text-sm">
              <span>Model</span>
              <input
                className={inputClass}
                value={model}
                onChange={(e) => setModel(e.target.value)}
              />
            </label>
            <label className="grid gap-1 text-sm">
              <span>Top-K sources</span>
              <input
                className={inputClass}
                type="number"
                min={1}
                max={10}
                value={topK}
                onChange={(e) => setTopK(e.target.value)}
              />
            </label>
            <label className="grid gap-1 text-sm">
              <span>Temperature</span>
              <input
                className={inputClass}
                type="number"
                step="0.1"
                min={0}
                max={2}
                value={temperature}
                onChange={(e) => setTemperature(e.target.value)}
              />
            </label>
            <label className="grid gap-1 text-sm">
              <span>Max tokens</span>
              <input
                className={inputClass}
                type="number"
                min={64}
                max={4096}
                value={maxTokens}
                onChange={(e) => setMaxTokens(e.target.value)}
              />
            </label>
          </div>
          <label className="grid gap-1 text-sm">
            <span>System prompt</span>
            <textarea
              className={inputClass}
              rows={2}
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
            />
          </label>
          <ActionButton disabled={busy} type="submit">
            Save AI config
          </ActionButton>
        </form>
      </Panel>

      <Panel title="RAG Knowledge Index">
        <form className="grid gap-3" onSubmit={addDocument}>
          <label className="grid gap-1 text-sm">
            <span>Document title</span>
            <input
              className={inputClass}
              required
              placeholder="e.g. IELTS Writing Band 8 Rubric"
              value={docTitle}
              onChange={(e) => setDocTitle(e.target.value)}
            />
          </label>
          <label className="grid gap-1 text-sm">
            <span>Source tag (optional)</span>
            <input
              className={inputClass}
              placeholder="e.g. rubric.md"
              value={docSource}
              onChange={(e) => setDocSource(e.target.value)}
            />
          </label>
          <label className="grid gap-1 text-sm">
            <span>Content</span>
            <textarea
              className={inputClass}
              required
              rows={3}
              placeholder="Paste text, notes, or extracted file content to index..."
              value={docContent}
              onChange={(e) => setDocContent(e.target.value)}
            />
          </label>
          <ActionButton disabled={busy} type="submit">
            Index document
          </ActionButton>
        </form>

        <ul className="grid gap-2 text-sm">
          {documents.map((doc) => (
            <li
              key={doc.id}
              className="flex items-start justify-between gap-3 rounded border border-slate-800 p-2"
            >
              <div>
                <strong>{doc.title}</strong>{" "}
                <span className="opacity-70">({doc.source})</span>
                <p className="opacity-80">{doc.excerpt}</p>
              </div>
              <ActionButton
                type="button"
                secondary
                onClick={() => removeDocument(doc.id)}
              >
                Delete
              </ActionButton>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel title="RAG Query & Response">
        <form className="grid gap-3" onSubmit={runQuery}>
          <label className="grid gap-1 text-sm">
            <span>Query</span>
            <textarea
              className={inputClass}
              required
              rows={2}
              placeholder="Ask a question to pull matching sources and generate a grounded response..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <ActionButton disabled={busy} type="submit">
            Pull &amp; get response
          </ActionButton>
        </form>

        {result && (
          <div className="grid gap-3 rounded border border-slate-800 p-3 text-sm">
            <p className="opacity-75">
              Mode: {result.mode} | Model: {result.model}
            </p>
            <p>{result.answer}</p>
            {result.sources.length > 0 && (
              <div>
                <strong>Pulled sources:</strong>
                <ul className="mt-1 list-disc pl-5">
                  {result.sources.map((s) => (
                    <li key={s.id}>
                      {s.title} ({s.source}, score {s.score})
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </Panel>
    </div>
  );
}
