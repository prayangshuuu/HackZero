"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main>
      <p role="alert">This page could not be loaded.</p>
      <button type="button" onClick={reset}>
        Try again
      </button>
    </main>
  );
}
