import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, it } from "node:test";
import { run, type Io } from "../src/cli.ts";
import { resolveStack } from "../src/stacks.ts";
import { VERSION } from "../src/version.ts";
import { scratch, templates } from "./helpers.ts";

function io(overrides: Partial<Io> & { answers?: string[] } = {}) {
  const out: string[] = [];
  const err: string[] = [];
  const answers = [...(overrides.answers ?? [])];
  const value: Io = {
    stdout: (text) => out.push(text),
    stderr: (text) => err.push(text),
    interactive: false,
    ask: () => Promise.resolve(answers.shift() ?? ""),
    ...overrides,
  };
  return { value, out, err };
}

describe("stack selection", () => {
  it("resolves IDs and aliases case-insensitively", () => {
    assert.equal(resolveStack("TypeScript"), "typescript");
    assert.equal(resolveStack(" nextjs "), "typescript");
    assert.equal(resolveStack("py"), "django");
    assert.equal(resolveStack("PHP"), "laravel");
    assert.throws(() => resolveStack("rails"), /Unknown stack "rails"/);
    assert.throws(() => resolveStack("constructor"), /Unknown stack/);
  });
});

describe("run", () => {
  it("prints help, version and stacks", async () => {
    for (const [args, expected] of [
      [["--help"], /Usage: create-hackzero/],
      [["-v"], new RegExp(`^${VERSION.replaceAll(".", "\\.")}$`)],
      [["--list-stacks"], /^typescript\t/],
    ] as const) {
      const { value, out } = io();
      assert.equal(await run([...args], value), 0);
      assert.match(out.join("\n"), expected);
    }
  });

  it("keeps the version in step with the package", async () => {
    const pkg = JSON.parse(
      await readFile(new URL("../package.json", import.meta.url), "utf8"),
    ) as { version: string };
    assert.equal(VERSION, pkg.version);
  });

  it("rejects unknown options, stacks and extra arguments with status 2", async () => {
    for (const args of [
      ["app", "--stack", "rails"],
      ["app", "--force", "--stack", "php"],
      ["a", "b", "--stack", "php"],
      ["app"],
      ["--stack", "php"],
    ]) {
      const { value, err } = io();
      assert.equal(await run(args, value), 2, args.join(" "));
      assert.match(err.join("\n"), /Usage:/);
    }
  });

  it("generates non-interactively and prints next steps", async () => {
    const cwd = await scratch("cli");
    const { value, out } = io({ cwd, templateDir: await templates() });
    assert.equal(await run(["demo-app", "-s", "php"], value), 0);
    assert.match(out.join("\n"), /Created a laravel project/);
    assert.match(out.join("\n"), /php artisan migrate/);
    assert.ok((await readdir(join(cwd, "demo-app"))).includes("artisan"));

    const again = io({ cwd, templateDir: await templates() });
    assert.equal(await run(["demo-app", "-s", "php"], again.value), 1);
    assert.match(again.err.join("\n"), /not empty/);
  });

  it("prompts for a directory and a numbered stack in a terminal", async () => {
    const cwd = await scratch("interactive");
    const { value, out } = io({
      cwd,
      templateDir: await templates(),
      interactive: true,
      answers: ["prompted", "2"],
    });
    assert.equal(await run([], value), 0);
    assert.match(out.join("\n"), /Created a django project/);
    assert.ok((await readdir(join(cwd, "prompted"))).includes("manage.py"));
  });

  it("runs as an executable entry point", () => {
    const cli = new URL("../src/cli.ts", import.meta.url).pathname;
    assert.equal(
      execFileSync("node", [cli, "--version"]).toString().trim(),
      VERSION,
    );
    const missing = spawnSync("node", [cli], { encoding: "utf8" });
    assert.equal(missing.status, 2);
    assert.match(
      missing.stderr,
      /required when not running in an interactive terminal/,
    );
  });
});

describe("feature options", () => {
  it("lists a stack's features", async () => {
    const { value, out } = io({ templateDir: await templates() });
    assert.equal(await run(["--list-features", "-s", "django"], value), 0);
    assert.match(
      out.join("\n"),
      /^ai-chat\toptional\t.*\(requires toolkit\)$/m,
    );
    assert.match(out.join("\n"), /^auth\tcore\t/m);
    const missing = io();
    assert.equal(await run(["--list-features"], missing.value), 2);
  });

  it("generates with --features and --without and rejects both together", async () => {
    const cwd = await scratch("features");
    const templateDir = await templates();
    const only = io({ cwd, templateDir });
    assert.equal(
      await run(["chat-only", "-s", "php", "-f", "ai-chat"], only.value),
      0,
    );
    assert.match(
      only.out.join("\n"),
      /Added required features: workspace, toolkit/,
    );

    const none = io({ cwd, templateDir });
    assert.equal(
      await run(["bare", "-s", "django", "--features", "none"], none.value),
      0,
    );
    assert.match(none.out.join("\n"), /Left out: ai-chat, toolkit, workspace/);
    assert.ok(!(await readdir(join(cwd, "bare"))).includes("toolkit"));

    const blocked = io({ cwd, templateDir });
    assert.equal(
      await run(["x", "-s", "php", "--without", "workspace"], blocked.value),
      2,
    );
    assert.match(blocked.err.join("\n"), /toolkit requires workspace/);
    assert.deepEqual((await readdir(cwd)).sort(), ["bare", "chat-only"]);

    const both = io({ cwd, templateDir });
    assert.equal(
      await run(["y", "-s", "php", "-f", "a", "-w", "b"], both.value),
      2,
    );
  });

  it("prompts for features after a prompted stack", async () => {
    const cwd = await scratch("prompt-features");
    const { value, out } = io({
      cwd,
      templateDir: await templates(),
      interactive: true,
      answers: ["picked", "laravel", "toolkit"],
    });
    assert.equal(await run([], value), 0);
    assert.match(out.join("\n"), /Optional features:/);
    assert.match(out.join("\n"), /Left out: ai-chat/);
  });
});
