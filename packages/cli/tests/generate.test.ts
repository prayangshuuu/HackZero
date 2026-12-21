import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  lstat,
  mkdir,
  readdir,
  readFile,
  symlink,
  writeFile,
} from "node:fs/promises";
import { join } from "node:path";
import { describe, it } from "node:test";
import { indexFiles } from "../scripts/bundle-templates.ts";
import { GenerationError, UsageError } from "../src/errors.ts";
import { generate, pendingDirectories } from "../src/generate.ts";
import { STACK_IDS } from "../src/stacks.ts";
import { REPO, scratch, templates } from "./helpers.ts";

const EXTRA = [
  "AGENTS.md",
  "CLAUDE.md",
  "README.md",
  ".gitignore",
  "schemas/feature.schema.json",
  "skills/supertrack/SKILL.md",
  ".agents/skills/supertrack/SKILL.md",
  ".claude/skills/supertrack/SKILL.md",
];

async function walk(root: string, prefix = ""): Promise<string[]> {
  const found: string[] = [];
  for (const entry of await readdir(join(root, prefix), {
    withFileTypes: true,
  })) {
    const path = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) found.push(...(await walk(root, path)));
    else found.push(path);
  }
  return found.sort();
}

describe("generate", () => {
  for (const stack of STACK_IDS) {
    it(`creates a standalone ${stack} project from tracked files only`, async () => {
      const parent = await scratch(`generate-${stack}`);
      const result = await generate({
        stack,
        target: "my-app",
        features: { exclude: [] },
        cwd: parent,
        templateDir: await templates(),
      });
      const tracked = indexFiles(REPO, `stacks/${stack}/`);
      const expected = [...tracked.map((file) => file.path), ...EXTRA].sort();
      assert.deepEqual(await walk(result.root), expected);
      assert.equal(result.files, expected.length);
      assert.deepEqual(await readdir(parent), ["my-app"]);

      for (const file of tracked) {
        const path = join(result.root, file.path);
        assert.deepEqual(await readFile(path), file.data, file.path);
        assert.equal(
          (await lstat(path)).mode & 0o111,
          file.mode & 0o111,
          file.path,
        );
      }
      const skill = await readFile(join(REPO, "skills/supertrack/SKILL.md"));
      for (const mirror of EXTRA.filter((path) => path.endsWith("SKILL.md"))) {
        assert.deepEqual(await readFile(join(result.root, mirror)), skill);
      }
      const manifest = JSON.parse(
        await readFile(join(result.root, "features.json"), "utf8"),
      ) as { stack: string; kind: string };
      assert.equal(manifest.stack, stack);
      assert.equal(manifest.kind, "installed");
      const readme = await readFile(join(result.root, "README.md"), "utf8");
      assert.doesNotMatch(readme, /stacks\//);
    });
  }

  it("generated projects keep their ignore rules for secrets and dependencies", async () => {
    const parent = await scratch("ignore");
    const { root } = await generate({
      stack: "laravel",
      target: "ignored",
      cwd: parent,
      templateDir: await templates(),
    });
    execFileSync("git", ["init", "-q"], { cwd: root });
    const ignored = execFileSync(
      "git",
      [
        "check-ignore",
        "--no-index",
        ".env",
        "vendor/autoload.php",
        "database/database.sqlite",
      ],
      { cwd: root },
    )
      .toString()
      .trim()
      .split("\n");
    assert.equal(ignored.length, 3);
  });

  it("uses an existing empty directory", async () => {
    const parent = await scratch("empty");
    await mkdir(join(parent, "empty"));
    const result = await generate({
      stack: "django",
      target: "empty",
      cwd: parent,
      templateDir: await templates(),
    });
    assert.ok((await readdir(result.root)).includes("manage.py"));
  });

  it("never overwrites existing files or follows a symlinked target", async () => {
    const parent = await scratch("refuse");
    const templateDir = await templates();
    await mkdir(join(parent, "busy"));
    await writeFile(join(parent, "busy", "keep.txt"), "mine");
    await writeFile(join(parent, "file"), "mine");
    await mkdir(join(parent, "elsewhere"));
    await symlink(join(parent, "elsewhere"), join(parent, "link"));

    for (const target of ["busy", "file", "link"]) {
      await assert.rejects(
        generate({ stack: "laravel", target, cwd: parent, templateDir }),
        GenerationError,
        target,
      );
    }
    assert.equal(
      await readFile(join(parent, "busy", "keep.txt"), "utf8"),
      "mine",
    );
    assert.deepEqual(await readdir(join(parent, "elsewhere")), []);
    assert.deepEqual((await readdir(parent)).sort(), [
      "busy",
      "elsewhere",
      "file",
      "link",
    ]);
    await assert.rejects(
      generate({
        stack: "laravel",
        target: "missing/app",
        cwd: parent,
        templateDir,
      }),
      /parent directory/,
    );
  });

  it("validates the project directory name before reading templates", async () => {
    for (const target of [
      "My App",
      "-app",
      "app!",
      ".hidden",
      "x".repeat(65),
    ]) {
      await assert.rejects(
        generate({ stack: "laravel", target, templateDir: "/nonexistent" }),
        UsageError,
        target,
      );
    }
  });

  it("reports a missing template without writing", async () => {
    const parent = await scratch("missing");
    await assert.rejects(
      generate({
        stack: "laravel",
        target: "app",
        cwd: parent,
        templateDir: parent,
      }),
      /template is missing/,
    );
    assert.deepEqual(await readdir(parent), []);
  });

  it("rolls back a partially written project", async () => {
    const parent = await scratch("rollback");
    await assert.rejects(
      generate({
        stack: "typescript",
        target: "app",
        cwd: parent,
        templateDir: await templates(),
        afterWrite: (written) => {
          if (written === 5) throw new Error("disk full");
        },
      }),
      /rolled back: disk full/,
    );
    assert.deepEqual(await readdir(parent), []);
    assert.equal(pendingDirectories.size, 0);
  });
});
