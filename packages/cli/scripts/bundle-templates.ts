/**
 * Bundle each stack's tracked files from the Git index, plus the Supertrack
 * skill, feature schema and standalone project files, into template archives.
 */
import { execFileSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createArchive } from "../src/archive.ts";
import { STACK_IDS, type StackId } from "../src/stacks.ts";

type Mode = 0o644 | 0o755;
interface SourceFile {
  path: string;
  mode: Mode;
  data: Buffer;
}

function git(repo: string, args: string[]): Buffer {
  return execFileSync("git", args, { cwd: repo, maxBuffer: 64 * 1024 * 1024 });
}

/** Read regular files staged under a prefix, rejecting links and conflicts. */
export function indexFiles(repo: string, prefix: string): SourceFile[] {
  const listing = git(repo, ["ls-files", "-z", "--stage", "--", prefix]);
  const files: SourceFile[] = [];
  for (const record of listing.toString("utf8").split("\0")) {
    if (record === "") continue;
    const [attributes = "", path = ""] = record.split("\t");
    const [mode, object, stage] = attributes.split(" ");
    if ((mode !== "100644" && mode !== "100755") || stage !== "0" || !object) {
      throw new Error(`Expected a regular staged file: ${path}`);
    }
    files.push({
      path: path.slice(prefix.length),
      mode: mode === "100755" ? 0o755 : 0o644,
      data: git(repo, ["cat-file", "blob", object]),
    });
  }
  return files;
}

function single(repo: string, path: string): Buffer {
  const [file] = indexFiles(repo, path).filter((entry) => entry.path === "");
  if (!file) throw new Error(`Missing staged file: ${path}`);
  return file.data;
}

export function stackFiles(repo: string, stack: StackId): SourceFile[] {
  const files = indexFiles(repo, `stacks/${stack}/`);
  if (files.length === 0) throw new Error(`No staged files for ${stack}`);
  const skill = single(repo, "skills/supertrack/SKILL.md");
  const asset = (name: string) => single(repo, `packages/cli/assets/${name}`);
  const extra: SourceFile[] = [
    { path: "skills/supertrack/SKILL.md", mode: 0o644, data: skill },
    { path: ".agents/skills/supertrack/SKILL.md", mode: 0o644, data: skill },
    { path: ".claude/skills/supertrack/SKILL.md", mode: 0o644, data: skill },
    {
      path: "schemas/feature.schema.json",
      mode: 0o644,
      data: single(repo, "schemas/feature.schema.json"),
    },
    { path: "AGENTS.md", mode: 0o644, data: asset("AGENTS.md") },
    { path: "CLAUDE.md", mode: 0o644, data: asset("CLAUDE.md") },
    { path: "README.md", mode: 0o644, data: asset(`${stack}/README.md`) },
    { path: ".gitignore", mode: 0o644, data: asset(`${stack}/gitignore`) },
  ];
  const owned = new Set(files.map((file) => file.path.toLowerCase()));
  for (const file of extra) {
    if (owned.has(file.path.toLowerCase())) {
      throw new Error(`Stack ${stack} already contains ${file.path}`);
    }
  }
  return [...files, ...extra];
}

export async function bundleTemplates(repo: string, outDir: string) {
  await mkdir(outDir, { recursive: true });
  for (const stack of STACK_IDS) {
    const archive = createArchive(stack, stackFiles(repo, stack));
    await writeFile(join(outDir, `${stack}.json`), JSON.stringify(archive));
  }
}

if (import.meta.main) {
  const repo = git(process.cwd(), ["rev-parse", "--show-toplevel"])
    .toString()
    .trim();
  const outDir = fileURLToPath(new URL("../templates/", import.meta.url));
  await bundleTemplates(repo, outDir);
  process.stdout.write(
    `Bundled ${STACK_IDS.join(", ")} templates into ${outDir}\n`,
  );
}
