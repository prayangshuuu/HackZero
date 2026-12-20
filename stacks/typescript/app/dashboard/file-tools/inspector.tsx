"use client";

import { type ChangeEvent, useRef, useState } from "react";
import { ActionButton, Panel } from "../../../components/ui";
import { inspectText } from "./text-tools";

export function Inspector() {
  const [result, setResult] = useState<ReturnType<typeof inspectText>>();
  const [error, setError] = useState("");
  const selection = useRef(0);

  async function load(event: ChangeEvent<HTMLInputElement>) {
    const version = ++selection.current;
    const file = event.target.files?.[0];
    setError("");
    setResult(undefined);
    if (!file) return;
    if (file.size > 128 * 1024) {
      setError("Select a text file up to 128 KiB.");
      return;
    }
    try {
      const text = new TextDecoder("utf-8", { fatal: true }).decode(
        await file.arrayBuffer(),
      );
      if (selection.current === version) setResult(inspectText(text));
    } catch {
      if (selection.current === version)
        setError("The file could not be read as UTF-8.");
    }
  }

  function download() {
    if (!result?.formatted) return;
    const url = URL.createObjectURL(
      new Blob([result.formatted], { type: "application/json" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "formatted.json";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <Panel title="Inspect a text file">
      <p>Files stay in this browser.</p>
      <label className="grid max-w-sm gap-1">
        UTF-8 text or JSON (up to 128 KiB)
        <input
          onChange={load}
          type="file"
          className="rounded border border-slate-600 p-2"
        />
      </label>
      {error && <p role="alert">{error}</p>}
      {result && (
        <div aria-live="polite" className="space-y-3">
          <p>
            {result.lines} lines · {result.words} words
          </p>
          {result.formatted && (
            <>
              <pre className="max-h-72 overflow-auto rounded-lg bg-slate-950 p-4">
                <code>{result.formatted}</code>
              </pre>
              <ActionButton type="button" onClick={download}>
                Download formatted JSON
              </ActionButton>
            </>
          )}
        </div>
      )}
    </Panel>
  );
}
