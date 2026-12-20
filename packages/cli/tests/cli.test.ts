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
      [["--help"], /Usage: hackzero <command>/],
      [["-v"], new RegExp(`^${VERSION.replaceAll(".", "\\.")}$`)],
      [["stacks"], /^typescript\t/],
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

  it("rejects unknown commands, options, stacks and extra arguments with status 2", async () => {
    for (const args of [
      [],
      ["app", "--stack", "php"],
      ["new", "app", "--stack", "rails"],
      ["new", "app", "--force", "--stack", "php"],
      ["new", "a", "b", "--stack", "php"],
      ["new", "app"],
      ["new", "--stack", "php"],
      ["new", "app", "--stack", "php", "--dry-run"],
      ["stacks", "extra"],
      ["install"],
      ["uninstall"],
      ["install", "auth", "--with", "x"],
      ["list", "--stack", "php", "--dir", "."],
    ]) {
      const { value, err } = io();
      assert.equal(await run(args, value), 2, args.join(" "));
      assert.match(err.join("\n"), /Usage:/);
    }
  });

  it("creates a blank app by default and prints next steps", async () => {
    const cwd = await scratch("cli");
    const { value, out } = io({ cwd, templateDir: await templates() });
    assert.equal(await run(["new", "demo-app", "-s", "php"], value), 0);
    const text = out.join("\n");
    assert.match(text, /Created a laravel app/);
    assert.match(text, /it is a blank app/);
    assert.match(text, /php artisan migrate/);
    assert.match(text, /npx hackzero install <kit>/);
    const files = await readdir(join(cwd, "demo-app"));
    assert.ok(files.includes("artisan"));
    const manifest = JSON.parse(
      await readFile(join(cwd, "demo-app", "features.json"), "utf8"),
    ) as { features: { id: string; removable: boolean }[] };
    assert.deepEqual(
      manifest.features.filter((f) => f.removable).map((f) => f.id),
      [],
    );

    const again = io({ cwd, templateDir: await templates() });
    assert.equal(await run(["new", "demo-app", "-s", "php"], again.value), 1);
    assert.match(again.err.join("\n"), /not empty/);
  });

  it("prompts for a directory, a numbered stack and kits in a terminal", async () => {
    const cwd = await scratch("interactive");
    const { value, out } = io({
      cwd,
      templateDir: await templates(),
      interactive: true,
      answers: ["prompted", "2", ""],
    });
    assert.equal(await run([], value), 0);
    assert.match(out.join("\n"), /Starter kits/);
    assert.match(out.join("\n"), /Created a django app/);
    const files = await readdir(join(cwd, "prompted"));
    assert.ok(files.includes("manage.py"));
    assert.ok(!files.includes("toolkit"));
  });

  it("runs as an executable entry point", () => {
    const cli = new URL("../src/cli.ts", import.meta.url).pathname;
    assert.equal(
      execFileSync("node", [cli, "--version"]).toString().trim(),
      VERSION,
    );
    const missing = spawnSync("node", [cli, "new"], { encoding: "utf8" });
    assert.equal(missing.status, 2);
    assert.match(
      missing.stderr,
      /required when not running in an interactive terminal/,
    );
  });
});

describe("kit options", () => {
  it("lists a stack's kits without the base app", async () => {
    const { value, out } = io({ templateDir: await templates() });
    assert.equal(await run(["list", "--stack", "django"], value), 0);
    const text = out.join("\n");
    assert.match(text, /^ai-chat\t.*\(requires toolkit\)$/m);
    assert.match(text, /^auth\tAuthentication and dashboards$/m);
    assert.doesNotMatch(text, /^(core|ui|landing|health)\t/m);
  });

  it("installs kits and their requirements with --with", async () => {
    const cwd = await scratch("with");
    const templateDir = await templates();
    const chat = io({ cwd, templateDir });
    assert.equal(
      await run(
        ["new", "chat-only", "-s", "php", "--with", "ai-chat"],
        chat.value,
      ),
      0,
    );
    const text = chat.out.join("\n");
    assert.match(text, /Installed kits: auth, workspace, toolkit, ai-chat/);
    assert.match(text, /Required kits included: auth, workspace, toolkit/);

    const unknown = io({ cwd, templateDir });
    assert.equal(
      await run(["new", "x", "-s", "php", "--with", "payments"], unknown.value),
      2,
    );
    assert.match(unknown.err.join("\n"), /Unknown laravel kit "payments"/);
    assert.deepEqual(await readdir(cwd), ["chat-only"]);
  });

  it("prompts for kits after a prompted stack", async () => {
    const cwd = await scratch("prompt-kits");
    const { value, out } = io({
      cwd,
      templateDir: await templates(),
      interactive: true,
      answers: ["picked", "laravel", "toolkit"],
    });
    assert.equal(await run([], value), 0);
    assert.match(out.join("\n"), /Installed kits: auth, workspace, toolkit/);
  });
});
