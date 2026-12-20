"use client";

import { useState, type FormEvent } from "react";
import { ActionButton } from "../../../components/ui";

type Turn = { role: "user" | "assistant"; content: string };

export function ChatForm({
  providerAvailable,
}: {
  providerAvailable: boolean;
}) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [message, setMessage] = useState("");
  const [mode, setMode] = useState("local");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || !message.trim()) return;
    setPending(true);
    setError("");
    const next: Turn[] = [...turns, { role: "user", content: message.trim() }];
    try {
      const response = await fetch("/dashboard/chat/reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          turns: next
            .slice(-7)
            .map((turn) => ({ ...turn, content: turn.content.slice(0, 1000) })),
        }),
      });
      const data = await response.json();
      if (!response.ok || typeof data.reply !== "string") {
        setError(
          typeof data.error === "string"
            ? data.error
            : "The chat request failed.",
        );
        return;
      }
      const reply: Turn = { role: "assistant", content: data.reply };
      setTurns([...next, reply].slice(-24));
      setMessage("");
    } catch {
      setError("The chat request failed. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-5">
      <ol className="space-y-3" aria-live="polite" aria-label="Conversation">
        {turns.map((turn, index) => (
          <li
            key={index}
            className="rounded-xl border border-slate-800 bg-slate-900 p-4"
          >
            <strong className="text-emerald-300">
              {turn.role === "user" ? "You" : "HackZero"}
            </strong>
            <p className="mt-1 whitespace-pre-wrap break-words">
              {turn.content}
            </p>
          </li>
        ))}
      </ol>
      <form onSubmit={send} className="space-y-3">
        {providerAvailable && (
          <label className="grid gap-1">
            Chat mode
            <select
              value={mode}
              disabled={pending}
              onChange={(event) => setMode(event.target.value)}
              className="rounded border border-slate-600 bg-slate-950 p-2"
            >
              <option value="local">Local demo</option>
              <option value="provider">
                OpenAI (send recent messages to provider)
              </option>
            </select>
          </label>
        )}
        <label className="grid gap-1">
          Message
          <textarea
            value={message}
            disabled={pending}
            onChange={(event) => setMessage(event.target.value)}
            maxLength={1000}
            required
            rows={4}
            className="rounded-lg border border-slate-600 p-3"
          />
        </label>
        <div className="flex flex-wrap gap-3">
          <ActionButton type="submit" disabled={pending}>
            {pending ? "Waiting for reply" : "Send message"}
          </ActionButton>
          {turns.length > 0 && (
            <ActionButton
              type="button"
              disabled={pending}
              secondary
              onClick={() => setTurns([])}
            >
              Clear conversation
            </ActionButton>
          )}
        </div>
        {error && (
          <p role="alert" className="text-rose-300">
            {error}
          </p>
        )}
      </form>
    </div>
  );
}
