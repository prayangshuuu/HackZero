import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { GenerationError } from "./errors.ts";
import { isStackId, type StackId } from "./stacks.ts";

export const ARCHIVE_FORMAT = "hackzero-template";
export const ARCHIVE_VERSION = 1;
export const MAX_ARCHIVE_BYTES = 32 * 1024 * 1024;
const MAX_PATH_LENGTH = 240;
const MAX_FILES = 2000;

export interface ArchiveEntry {
  path: string;
  mode: number;
  sha256: string;
  content: string;
}

export interface TemplateArchive {
  format: typeof ARCHIVE_FORMAT;
  version: typeof ARCHIVE_VERSION;
  stack: StackId;
  files: ArchiveEntry[];
}

export interface TemplateFile {
  path: string;
  mode: 0o644 | 0o755;
  data: Buffer;
}

const DENIED_SEGMENTS = new Set([
  ".git",
  "node_modules",
  "vendor",
  ".venv",
  "venv",
  "__pycache__",
  ".next",
  ".vercel",
  ".dart_tool",
  ".flutter-plugins",
  ".flutter-plugins-dependencies",
]);
const DENIED_NAME =
  /^(?:\.env(?:\..*)?|.*\.(?:pem|key|p12|pfx|jks|sqlite|sqlite3|db|log|dump))$/i;
const ALLOWED_ENV_NAME = /^\.env(?:\..+)?\.example$/;

export function sha256(data: Buffer): string {
  return createHash("sha256").update(data).digest("hex");
}

/**
 * Throw unless the path is a normalized relative POSIX path inside the project
 * that does not name dependencies, version control, secrets or local data.
 */
export function checkTemplatePath(path: string): void {
  const segments = path.split("/");
  const valid =
    path.length > 0 &&
    path.length <= MAX_PATH_LENGTH &&
    !path.startsWith("/") &&
    !/[\\\0:]/.test(path) &&
    segments.every((part) => part !== "" && part !== "." && part !== "..");
  if (!valid) {
    throw new GenerationError(`Unsafe template path: ${JSON.stringify(path)}`);
  }
  const name = segments.at(-1) ?? "";
  if (
    segments.some((part) => DENIED_SEGMENTS.has(part.toLowerCase())) ||
    (DENIED_NAME.test(name) && !ALLOWED_ENV_NAME.test(name))
  ) {
    throw new GenerationError(`Template contains a denied path: ${path}`);
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Parse and fully verify an archive before anything is written. */
export function parseArchive(text: string, stack: StackId): TemplateFile[] {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new GenerationError(`The ${stack} template is not valid JSON.`);
  }
  if (
    !isRecord(value) ||
    value.format !== ARCHIVE_FORMAT ||
    value.version !== ARCHIVE_VERSION ||
    typeof value.stack !== "string" ||
    !isStackId(value.stack) ||
    value.stack !== stack ||
    !Array.isArray(value.files) ||
    value.files.length === 0 ||
    value.files.length > MAX_FILES
  ) {
    throw new GenerationError(
      `The ${stack} template has an unsupported format.`,
    );
  }

  const files: TemplateFile[] = [];
  const seen = new Set<string>();
  for (const entry of value.files as unknown[]) {
    if (
      !isRecord(entry) ||
      typeof entry.path !== "string" ||
      (entry.mode !== 0o644 && entry.mode !== 0o755) ||
      typeof entry.sha256 !== "string" ||
      typeof entry.content !== "string"
    ) {
      throw new GenerationError(`The ${stack} template has an invalid entry.`);
    }
    checkTemplatePath(entry.path);
    const key = entry.path.toLowerCase();
    if (seen.has(key)) {
      throw new GenerationError(`Duplicate template path: ${entry.path}`);
    }
    seen.add(key);
    const data = Buffer.from(entry.content, "base64");
    if (data.toString("base64") !== entry.content) {
      throw new GenerationError(`Invalid encoding for ${entry.path}`);
    }
    if (sha256(data) !== entry.sha256) {
      throw new GenerationError(`Checksum mismatch for ${entry.path}`);
    }
    files.push({ path: entry.path, mode: entry.mode, data });
  }

  for (const file of files) {
    const parts = file.path.split("/");
    for (let index = 1; index < parts.length; index++) {
      if (seen.has(parts.slice(0, index).join("/").toLowerCase())) {
        throw new GenerationError(
          `Template path ${file.path} is nested under a file.`,
        );
      }
    }
  }
  return files;
}

export function templateArchivePath(templateDir: string, stack: StackId) {
  return join(templateDir, `${stack}.json`);
}

export async function loadTemplate(
  templateDir: string,
  stack: StackId,
): Promise<TemplateFile[]> {
  let raw: Buffer;
  try {
    raw = await readFile(templateArchivePath(templateDir, stack));
  } catch {
    throw new GenerationError(
      `The ${stack} template is missing. Run "npm run bundle" in packages/cli first.`,
    );
  }
  if (raw.length > MAX_ARCHIVE_BYTES) {
    throw new GenerationError(`The ${stack} template is too large.`);
  }
  return parseArchive(raw.toString("utf8"), stack);
}

export function createArchive(
  stack: StackId,
  files: readonly { path: string; mode: 0o644 | 0o755; data: Buffer }[],
): TemplateArchive {
  const entries = [...files]
    .sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
    .map((file) => ({
      path: file.path,
      mode: file.mode,
      sha256: sha256(file.data),
      content: file.data.toString("base64"),
    }));
  const archive: TemplateArchive = {
    format: ARCHIVE_FORMAT,
    version: ARCHIVE_VERSION,
    stack,
    files: entries,
  };
  parseArchive(JSON.stringify(archive), stack);
  return archive;
}
