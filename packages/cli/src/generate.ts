import {
  lstat,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rename,
  rm,
  rmdir,
  stat,
  writeFile,
} from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { loadTemplate } from "./archive.ts";
import {
  catalogFromFiles,
  removeFeatures,
  selectFeatures,
  type FeatureRequest,
} from "./features.ts";
import { GenerationError, UsageError } from "./errors.ts";
import type { StackId } from "./stacks.ts";

export const DEFAULT_TEMPLATE_DIR = fileURLToPath(
  new URL("../templates/", import.meta.url),
);

const PROJECT_NAME = /^[a-z0-9][a-z0-9._-]{0,63}$/;

export interface GenerateOptions {
  stack: StackId;
  target: string;
  cwd?: string;
  templateDir?: string;
  features?: FeatureRequest;
  /** Test hook called after each written file. */
  afterWrite?: (written: number) => void;
}

export interface GenerateResult {
  root: string;
  files: number;
  kept: string[];
  removed: string[];
  added: string[];
}

const run = promisify(execFile);

/** Remove packages with npm itself so package.json and the lockfile stay consistent. */
async function removeNodePackages(root: string, packages: string[]) {
  const windows = process.platform === "win32";
  await run(
    windows ? "npm.cmd" : "npm",
    [
      "uninstall",
      ...packages,
      "--package-lock-only",
      "--ignore-scripts",
      "--no-audit",
      "--no-fund",
      "--offline",
    ],
    { cwd: root, shell: windows, timeout: 120_000 },
  );
  const manifest = JSON.parse(
    await readFile(join(root, "package.json"), "utf8"),
  ) as Record<string, Record<string, string> | undefined>;
  const left = packages.filter(
    (name) =>
      manifest.dependencies?.[name] !== undefined ||
      manifest.devDependencies?.[name] !== undefined,
  );
  if (left.length > 0) {
    throw new GenerationError(`npm did not remove ${left.join(", ")}.`);
  }
}

/** Temporary directories that must be removed if the process is interrupted. */
export const pendingDirectories = new Set<string>();

function code(error: unknown): string | undefined {
  return error instanceof Error && "code" in error
    ? String((error as NodeJS.ErrnoException).code)
    : undefined;
}

export function validateProjectName(target: string): string {
  const name = basename(resolve(target));
  if (!PROJECT_NAME.test(name)) {
    throw new UsageError(
      `Invalid project directory name "${name}". Use 1-64 lowercase letters, digits, ".", "_" or "-", starting with a letter or digit.`,
    );
  }
  return name;
}

/** Return true when the target can be created, false when it is an empty directory. */
async function inspectTarget(root: string): Promise<boolean> {
  const parent = dirname(root);
  const parentInfo = await stat(parent).catch(() => undefined);
  if (!parentInfo?.isDirectory()) {
    throw new GenerationError(`The parent directory ${parent} does not exist.`);
  }
  try {
    const info = await lstat(root);
    if (info.isSymbolicLink() || !info.isDirectory()) {
      throw new GenerationError(
        `${root} already exists and is not a directory.`,
      );
    }
    if ((await readdir(root)).length > 0) {
      throw new GenerationError(
        `${root} is not empty. Choose a new or empty directory; existing files are never overwritten.`,
      );
    }
    return false;
  } catch (error) {
    if (code(error) === "ENOENT") {
      return true;
    }
    throw error;
  }
}

export async function loadCatalog(
  stack: StackId,
  templateDir = DEFAULT_TEMPLATE_DIR,
) {
  return catalogFromFiles(await loadTemplate(templateDir, stack), stack);
}

/**
 * Move the staged project into place. POSIX rename replaces only an empty
 * directory and fails on a non-empty one, so concurrent writes are never lost.
 */
async function commit(staging: string, root: string, created: boolean) {
  try {
    await rename(staging, root);
  } catch (error) {
    if (created || !["EPERM", "EEXIST"].includes(code(error) ?? "")) {
      throw error;
    }
    await rmdir(root);
    await rename(staging, root);
  }
}

export async function generate(
  options: GenerateOptions,
): Promise<GenerateResult> {
  validateProjectName(options.target);
  const root = resolve(options.cwd ?? process.cwd(), options.target);
  const template = await loadTemplate(
    options.templateDir ?? DEFAULT_TEMPLATE_DIR,
    options.stack,
  );
  const catalog = catalogFromFiles(template, options.stack);
  const selection = selectFeatures(catalog, options.features);
  const project = new Map(template.map((file) => [file.path, file]));
  const packages = removeFeatures(project, catalog, selection);
  if (packages.length > 0 && options.stack !== "typescript") {
    throw new GenerationError(
      `Removing ${options.stack} packages (${packages.join(", ")}) is not supported.`,
    );
  }
  const files = [...project.values()];
  const created = await inspectTarget(root);

  const staging = await mkdtemp(
    join(dirname(root), `.${basename(root)}-hackzero-`),
  );
  pendingDirectories.add(staging);
  try {
    let written = 0;
    for (const file of files) {
      const destination = join(staging, ...file.path.split("/"));
      await mkdir(dirname(destination), { recursive: true, mode: 0o755 });
      await writeFile(destination, file.data, { flag: "wx", mode: file.mode });
      written += 1;
      options.afterWrite?.(written);
    }
    if (packages.length > 0) {
      await removeNodePackages(staging, packages);
    }
    await commit(staging, root, created);
    pendingDirectories.delete(staging);
    return {
      root,
      files: written,
      kept: selection.kept,
      removed: selection.removed,
      added: selection.added,
    };
  } catch (error) {
    await rm(staging, { recursive: true, force: true });
    pendingDirectories.delete(staging);
    if (error instanceof GenerationError || error instanceof UsageError) {
      throw error;
    }
    throw new GenerationError(
      `Generation failed and was rolled back: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}
