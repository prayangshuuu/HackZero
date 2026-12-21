"use client";

import { useEffect, useSyncExternalStore } from "react";

const STORAGE_KEY = "hackzero-theme";
let selectedTheme: "light" | "dark" | null = null;

function getThemeSnapshot(): "light" | "dark" {
  if (selectedTheme) return selectedTheme;
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(STORAGE_KEY);
  } catch {
    // Storage may be disabled.
  }
  if (saved === "light" || saved === "dark") {
    return saved;
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function subscribe(callback: () => void): () => void {
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  media.addEventListener("change", callback);
  window.addEventListener("hackzero-theme-change", callback);
  return () => {
    media.removeEventListener("change", callback);
    window.removeEventListener("hackzero-theme-change", callback);
  };
}

export function ThemeToggle() {
  const theme = useSyncExternalStore<"light" | "dark" | null>(
    subscribe,
    getThemeSnapshot,
    () => null,
  );

  useEffect(() => {
    if (theme) document.documentElement.dataset.theme = theme;
  }, [theme]);

  if (!theme) {
    return null;
  }

  function toggle() {
    const next = theme === "dark" ? "light" : "dark";
    selectedTheme = next;
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Preference still applies for this session.
    }
    window.dispatchEvent(new Event("hackzero-theme-change"));
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={
        theme === "dark" ? "Switch to light theme" : "Switch to dark theme"
      }
      className="inline-flex size-10 items-center justify-center rounded-full border border-[var(--ua-border)] bg-[var(--ua-panel)] text-[var(--ua-fg)] transition-colors hover:border-[#FF7F50] hover:bg-[var(--ua-surface)]"
    >
      {theme === "dark" ? (
        <svg
          className="size-4.5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41m0-14.14-1.41 1.41M6.34 17.66l-1.41 1.41" />
        </svg>
      ) : (
        <svg
          className="size-4.5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
        </svg>
      )}
    </button>
  );
}
