import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  checkTemplatePath,
  createArchive,
  parseArchive,
  sha256,
} from "../src/archive.ts";
import { GenerationError } from "../src/errors.ts";

const file = (path: string, text = "x") => ({
  path,
  mode: 0o644 as const,
  data: Buffer.from(text),
});

describe("template paths", () => {
  it("accepts normal project paths and example environment files", () => {
    for (const path of [
      "app/page.tsx",
      ".env.example",
      ".claude/skills/supertrack/SKILL.md",
      "storage/logs/.gitignore",
      "app/api/v1/support-tickets/[id]/route.ts",
    ]) {
      assert.doesNotThrow(() => {
        checkTemplatePath(path);
      }, path);
    }
  });

  it("rejects traversal, absolute and malformed paths", () => {
    for (const path of [
      "",
      "/etc/passwd",
      "../outside",
      "a/../../b",
      "a//b",
      "./a",
      "a\\b",
      "C:/x",
      "a\0b",
      "x".repeat(241),
    ]) {
      assert.throws(
        () => {
          checkTemplatePath(path);
        },
        GenerationError,
        JSON.stringify(path),
      );
    }
  });

  it("rejects dependencies, version control, secrets and local data", () => {
    for (const path of [
      ".dart_tool/package_config.json",
      ".flutter-plugins",
      ".flutter-plugins-dependencies",
      ".env",
      ".env.local",
      "config/.env.production",
      "node_modules/pkg/index.js",
      "vendor/autoload.php",
      ".venv/bin/python",
      ".git/config",
      "Node_Modules/x",
      "database/database.sqlite",
      "db.sqlite3",
      "server.key",
      "cert.PEM",
      "storage/logs/laravel.log",
    ]) {
      assert.throws(
        () => {
          checkTemplatePath(path);
        },
        /denied path/,
        path,
      );
    }
  });
});

describe("archive parsing", () => {
  const valid = () =>
    createArchive("laravel", [file("a.txt"), file("b/c.txt")]);

  it("round-trips sorted, checksummed files", () => {
    const files = parseArchive(JSON.stringify(valid()), "laravel");
    assert.deepEqual(
      files.map((entry) => [entry.path, entry.data.toString()]),
      [
        ["a.txt", "x"],
        ["b/c.txt", "x"],
      ],
    );
  });

  it("rejects the wrong stack, format, mode and empty archives", () => {
    const archive = valid();
    assert.throws(
      () => parseArchive(JSON.stringify(archive), "django"),
      /format/,
    );
    assert.throws(() => parseArchive("{", "laravel"), /JSON/);
    assert.throws(
      () => parseArchive(JSON.stringify({ ...archive, version: 2 }), "laravel"),
      /format/,
    );
    assert.throws(
      () => parseArchive(JSON.stringify({ ...archive, files: [] }), "laravel"),
      /format/,
    );
    const [first, second] = archive.files;
    assert.ok(first && second);
    assert.throws(
      () =>
        parseArchive(
          JSON.stringify({
            ...archive,
            files: [{ ...first, mode: 0o777 }, second],
          }),
          "laravel",
        ),
      /invalid entry/,
    );
  });

  it("rejects tampered content, duplicates and file-directory clashes", () => {
    const archive = valid();
    const [first, second] = archive.files;
    assert.ok(first && second);
    const tampered = { ...first, content: Buffer.from("y").toString("base64") };
    assert.throws(
      () =>
        parseArchive(
          JSON.stringify({ ...archive, files: [tampered, second] }),
          "laravel",
        ),
      /Checksum/,
    );
    const duplicate = { ...first, path: "A.TXT" };
    assert.throws(
      () =>
        parseArchive(
          JSON.stringify({ ...archive, files: [first, duplicate] }),
          "laravel",
        ),
      /Duplicate/,
    );
    assert.throws(
      () => createArchive("laravel", [file("a"), file("a/b")]),
      /nested/,
    );
    const unsafe = {
      ...first,
      path: "../escape",
      sha256: sha256(Buffer.from("x")),
    };
    assert.throws(
      () =>
        parseArchive(
          JSON.stringify({ ...archive, files: [unsafe] }),
          "laravel",
        ),
      /Unsafe/,
    );
  });
});
