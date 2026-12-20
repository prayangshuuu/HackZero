import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, it } from "node:test";
import { run, type Io } from "../src/cli.ts";
import { scratch, templates } from "./helpers.ts";

function io(overrides: Partial<Io> = {}) {
  const out: string[] = [];
  const err: string[] = [];
  const value: Io = {
    stdout: (text) => out.push(text),
    stderr: (text) => err.push(text),
    interactive: false,
    ask: () => Promise.resolve(""),
    ...overrides,
  };
  return { value, out, err };
}

async function installedIds(dir: string): Promise<string[]> {
  const raw = await readFile(join(dir, "features.json"), "utf8");
  const manifest = JSON.parse(raw) as {
    features: { id: string; removable: boolean }[];
  };
  return manifest.features.filter((f) => f.removable).map((f) => f.id);
}

describe("flutter stack and backend sync", () => {
  it("generates a paired flutter app and syncs install/uninstall", async () => {
    const dir = await scratch("flutter-sync");
    const templateDir = await templates();
    const backendDir = join(dir, "backend");
    const flutterDir = join(dir, "mobile");

    const createIo = io({ templateDir });
    const code1 = await run(
      [
        "new",
        backendDir,
        "--stack",
        "django",
        "--with",
        "audit-logs,support-tickets",
        "--flutter",
        flutterDir,
      ],
      createIo.value,
    );
    assert.equal(code1, 0, createIo.err.join("\n"));
    assert.deepEqual((await installedIds(flutterDir)).sort(), [
      "audit-logs",
      "auth",
      "support-tickets",
    ]);

    const installIo = io({ templateDir });
    const code2 = await run(
      ["install", "system-settings", "-C", backendDir, "--flutter", flutterDir],
      installIo.value,
    );
    assert.equal(code2, 0, installIo.err.join("\n"));
    assert.deepEqual((await installedIds(flutterDir)).sort(), [
      "audit-logs",
      "auth",
      "support-tickets",
      "system-settings",
    ]);

    const uninstallIo = io({ templateDir });
    const code3 = await run(
      [
        "uninstall",
        "support-tickets",
        "-C",
        backendDir,
        "--flutter",
        flutterDir,
      ],
      uninstallIo.value,
    );
    assert.equal(code3, 0, uninstallIo.err.join("\n"));
    assert.deepEqual((await installedIds(flutterDir)).sort(), [
      "audit-logs",
      "auth",
      "system-settings",
    ]);
  });
});
