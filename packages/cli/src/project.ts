import { randomBytes } from "node:crypto";
import {
  lstat,
  mkdir,
  readdir,
  readFile,
  rename,
  rmdir,
  unlink,
  writeFile,
} from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import {
  checkTemplatePath,
  loadTemplate,
  type TemplateFile,
} from "./archive.ts";
import { GenerationError, UsageError } from "./errors.ts";
import {
  catalogFromFiles,
  findFeature,
  MANIFEST_PATH,
  parseCatalog,
  removeFeatures,
  selectFeatures,
  type Catalog,
} from "./features.ts";
import { DEFAULT_TEMPLATE_DIR } from "./generate.ts";
import {
  declared,
  installNodePackages,
  readPackageJson,
  removeNodePackages,
  type NodePackage,
} from "./npm.ts";
import { isStackId, type StackId } from "./stacks.ts";

/** Directories that hold dependencies, caches or build output, never project source. */
const SKIPPED_DIRECTORIES = new Set([
  ".git",
  "node_modules",
  "vendor",
  ".venv",
  "venv",
  "__pycache__",
  ".next",
  ".vercel",
  ".ruff_cache",
  ".pytest_cache",
  ".phpunit.cache",
  "staticfiles",
  "coverage",
  "out",
  "dist",
]);
/** Runtime data directories, such as Laravel session and cache storage. */
const SKIPPED_PATHS: Record<StackId, readonly string[]> = {
  typescript: [],
  django: ["media"],
  laravel: ["storage", "bootstrap/cache", "public/storage"],
  flutter: [".dart_tool", "build"],
};
/** Generated build and test caches, which are rebuilt and never hold source. */
const SKIPPED_FILES =
  /(?:\.tsbuildinfo|^next-env\.d\.ts|^\.phpunit\.result\.cache|^\.coverage)$/;
const MAX_SCANNED_FILE = 2 * 1024 * 1024;

export interface Project {
  root: string;
  stack: StackId;
  catalog: Catalog;
}

export interface Plan {
  action: "add" | "remove";
  project: Project;
  /** Features changed in dependency-safe order. */
  features: string[];
  /** Requirements added automatically. */
  added: string[];
  writes: Map<string, Buffer>;
  deletes: string[];
  retained: string[];
  removePackages: string[];
  addPackages: NodePackage[];
}

function isMigration(stack: StackId, path: string): boolean {
  if (stack === "django") return /(?:^|\/)migrations\/[^/]+\.py$/.test(path);
  if (stack === "laravel") return path.startsWith("database/migrations/");
  return false;
}

export async function openProject(directory: string): Promise<Project> {
  const root = resolve(directory);
  const manifestPath = join(root, MANIFEST_PATH);
  const info = await lstat(manifestPath).catch(() => undefined);
  if (!info?.isFile()) {
    throw new UsageError(
      `${root} is not a HackZero project: ${MANIFEST_PATH} is missing.`,
    );
  }
  const data = await readFile(manifestPath);
  let stack: unknown;
  try {
    stack = (JSON.parse(data.toString("utf8")) as { stack?: unknown }).stack;
  } catch {
    throw new GenerationError(`${MANIFEST_PATH} is not valid JSON.`);
  }
  if (typeof stack !== "string" || !isStackId(stack)) {
    throw new GenerationError(`${MANIFEST_PATH} names an unknown stack.`);
  }
  return { root, stack, catalog: parseCatalog(data, stack) };
}

/**
 * Read project source into memory. Dependencies, caches, symbolic links, large
 * files and anything that may hold secrets or local data are never read.
 */
async function readProjectFiles(
  root: string,
  stack: StackId,
): Promise<Map<string, TemplateFile>> {
  const files = new Map<string, TemplateFile>();
  const walk = async (relative: string) => {
    for (const entry of await readdir(join(root, relative), {
      withFileTypes: true,
    })) {
      const path = relative ? `${relative}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        if (
          !SKIPPED_DIRECTORIES.has(entry.name) &&
          !SKIPPED_PATHS[stack].includes(path)
        ) {
          await walk(path);
        }
        continue;
      }
      if (!entry.isFile() || SKIPPED_FILES.test(entry.name)) continue;
      try {
        checkTemplatePath(path);
      } catch {
        continue;
      }
      const info = await lstat(join(root, path));
      if (info.size > MAX_SCANNED_FILE) continue;
      files.set(path, {
        path,
        mode: info.mode & 0o111 ? 0o755 : 0o644,
        data: await readFile(join(root, path)),
      });
    }
  };
  await walk("");
  return files;
}

/** Reject paths that leave the project or pass through a symbolic link. */
async function assertContained(root: string, path: string) {
  checkTemplatePath(path);
  let current = root;
  for (const segment of path.split("/")) {
    current = join(current, segment);
    const info = await lstat(current).catch(() => undefined);
    if (!info) return;
    if (info.isSymbolicLink()) {
      throw new GenerationError(
        `Refusing to change ${path}: it passes through a symbolic link.`,
      );
    }
  }
}

export async function planRemove(
  project: Project,
  names: readonly string[],
): Promise<Plan> {
  if (names.length === 0)
    throw new UsageError("Name at least one kit to uninstall.");
  const ids = names.map((name) => findFeature(project.catalog, name).id);
  const selection = selectFeatures(project.catalog, { exclude: ids });
  const before = await readProjectFiles(project.root, project.stack);
  const after = new Map(before);
  const retained: string[] = [];
  const packages = removeFeatures(after, project.catalog, selection, {
    allowMissing: true,
    retain: (path) => {
      const keep = isMigration(project.stack, path);
      if (keep) retained.push(path);
      return keep;
    },
  });
  if (packages.length > 0 && project.stack !== "typescript") {
    throw new GenerationError(
      `Removing ${project.stack} packages is not supported.`,
    );
  }
  const installed = packages.length ? await readPackageJson(project.root) : {};
  return {
    action: "remove",
    project,
    features: selection.removed,
    added: [],
    writes: new Map(
      [...after]
        .filter(([path, file]) => !before.get(path)?.data.equals(file.data))
        .map(([path, file]) => [path, file.data]),
    ),
    deletes: [...before.keys()].filter((path) => !after.has(path)),
    retained,
    removePackages: packages.filter((name) => declared(installed, name)),
    addPackages: [],
  };
}

function excludedFrom(template: Catalog, kept: ReadonlySet<string>) {
  return template.features.filter((f) => !kept.has(f.id)).map((f) => f.id);
}

export async function planAdd(
  project: Project,
  names: readonly string[],
  templateDir = DEFAULT_TEMPLATE_DIR,
): Promise<Plan> {
  if (names.length === 0)
    throw new UsageError("Name at least one kit to install.");
  const files = await loadTemplate(templateDir, project.stack);
  const template = catalogFromFiles(files, project.stack);
  const byId = new Map(
    template.features.map((feature) => [feature.id, feature]),
  );
  const installed = new Set(
    project.catalog.features
      .map((feature) => feature.id)
      .filter((id) => byId.has(id)),
  );
  const wanted = names.map((name) => findFeature(template, name).id);
  const fresh = wanted.filter((id) => !installed.has(id));
  if (fresh.length === 0) {
    throw new UsageError(`Already installed: ${wanted.join(", ")}.`);
  }
  const kept = new Set(installed);
  const include = (id: string) => {
    if (kept.has(id)) return;
    kept.add(id);
    for (const requirement of byId.get(id)?.requires ?? [])
      include(requirement);
  };
  fresh.forEach(include);
  const adding = template.features
    .map((f) => f.id)
    .filter((id) => kept.has(id) && !installed.has(id));

  const state = (keep: ReadonlySet<string>) => {
    const map = new Map(files.map((file) => [file.path, file]));
    const selection = selectFeatures(template, {
      exclude: excludedFrom(template, keep),
    });
    removeFeatures(map, template, selection);
    return map;
  };
  let current: Map<string, TemplateFile>;
  try {
    current = state(installed);
  } catch (error) {
    throw new GenerationError(
      `The installed kits do not match this CLI's ${project.stack} template: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  const next = state(kept);

  const writes = new Map<string, Buffer>();
  const conflicts: string[] = [];
  for (const path of new Set([...current.keys(), ...next.keys()])) {
    if (path === MANIFEST_PATH) continue;
    const was = current.get(path)?.data;
    const will = next.get(path)?.data;
    if (will === undefined) {
      throw new GenerationError(`Installing kits would remove ${path}.`);
    }
    if (was?.equals(will)) continue;
    await assertContained(project.root, path);
    const disk = await readFile(join(project.root, path)).catch(
      () => undefined,
    );
    if (disk?.equals(will)) continue;
    if (was === undefined && disk !== undefined) {
      conflicts.push(`${path} already exists with different content`);
    } else if (was !== undefined && !disk?.equals(was)) {
      conflicts.push(`${path} has local changes`);
    } else {
      writes.set(path, will);
    }
  }
  if (conflicts.length > 0) {
    throw new GenerationError(
      `Cannot restore safely; nothing was changed. Resolve these first: ${conflicts.join("; ")}.`,
    );
  }

  const manifest = [...project.catalog.raw.features];
  for (const id of adding) {
    const entry = template.raw.features.find((item) => item.id === id);
    if (!entry) continue;
    const order = template.features.map((feature) => feature.id);
    const before = order.slice(0, order.indexOf(id)).reverse();
    const anchor = before
      .map((other) => manifest.findIndex((item) => item.id === other))
      .find((index) => index !== -1);
    manifest.splice(anchor === undefined ? 0 : anchor + 1, 0, entry);
  }
  writes.set(
    MANIFEST_PATH,
    Buffer.from(
      `${JSON.stringify({ ...project.catalog.raw, features: manifest }, null, 2)}\n`,
    ),
  );

  const packageNames =
    project.stack === "laravel"
      ? []
      : adding.flatMap((id) => byId.get(id)?.packages ?? []);
  if (packageNames.length > 0 && project.stack !== "typescript") {
    throw new GenerationError(
      `Adding ${project.stack} packages is not supported.`,
    );
  }
  const addPackages: NodePackage[] = [];
  if (packageNames.length > 0) {
    const source = JSON.parse(
      files.find((file) => file.path === "package.json")?.data.toString() ??
        "{}",
    ) as Record<string, Record<string, string> | undefined>;
    const local = await readPackageJson(project.root);
    for (const name of new Set(packageNames)) {
      if (declared(local, name)) continue;
      const prod = source.dependencies?.[name];
      const spec = prod ?? source.devDependencies?.[name];
      if (spec === undefined)
        throw new GenerationError(`The template does not declare ${name}.`);
      addPackages.push({ name, spec, dev: prod === undefined });
    }
  }

  return {
    action: "add",
    project,
    features: adding,
    added: adding.filter((id) => !fresh.includes(id)),
    writes,
    deletes: [],
    retained: [],
    removePackages: [],
    addPackages,
  };
}

async function writeAtomically(root: string, path: string, data: Buffer) {
  const destination = join(root, path);
  await mkdir(dirname(destination), { recursive: true });
  const temporary = `${destination}.hackzero-${randomBytes(6).toString("hex")}`;
  const mode = (await lstat(destination).catch(() => undefined))?.mode;
  await writeFile(temporary, data, {
    flag: "wx",
    mode: mode === undefined ? 0o644 : mode & 0o777,
  });
  await rename(temporary, destination);
}

async function pruneEmptyDirectories(root: string, path: string) {
  for (
    let directory = dirname(path);
    directory !== ".";
    directory = dirname(directory)
  ) {
    try {
      await rmdir(join(root, directory));
    } catch {
      return;
    }
  }
}

/** Apply a plan as one transaction. Any failure restores every touched file. */
export async function applyPlan(
  plan: Plan,
  hooks: { afterWrite?: () => void } = {},
) {
  const { root } = plan.project;
  const touched = [...plan.writes.keys(), ...plan.deletes];
  if (plan.removePackages.length || plan.addPackages.length) {
    touched.push("package.json", "package-lock.json");
  }
  const backup = new Map<string, Buffer | undefined>();
  for (const path of new Set(touched)) {
    await assertContained(root, path);
    backup.set(path, await readFile(join(root, path)).catch(() => undefined));
  }
  try {
    for (const [path, data] of plan.writes) {
      await writeAtomically(root, path, data);
      hooks.afterWrite?.();
    }
    for (const path of plan.deletes) {
      await unlink(join(root, path));
      await pruneEmptyDirectories(root, path);
    }
    if (plan.removePackages.length)
      await removeNodePackages(root, plan.removePackages);
    if (plan.addPackages.length)
      await installNodePackages(root, plan.addPackages);
  } catch (error) {
    for (const [path, data] of backup) {
      if (data === undefined) {
        await unlink(join(root, path)).catch(() => undefined);
        await pruneEmptyDirectories(root, path);
      } else {
        await writeAtomically(root, path, data);
      }
    }
    throw new GenerationError(
      `The ${plan.action} failed and every change was rolled back: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

export interface FeatureRow {
  id: string;
  name: string;
  installed: boolean;
  removable: boolean;
  requires: string[];
  requiredBy: string[];
}

/** Installed features plus any the bundled template can add. */
export async function describeProject(
  project: Project,
  templateDir = DEFAULT_TEMPLATE_DIR,
): Promise<FeatureRow[]> {
  const installed = project.catalog.features;
  const ids = new Set(installed.map((feature) => feature.id));
  const template = await loadTemplate(templateDir, project.stack)
    .then((files) => catalogFromFiles(files, project.stack).features)
    .catch(() => []);
  const rows = [
    ...installed.map((feature) => ({ feature, installed: true })),
    ...template
      .filter((feature) => !ids.has(feature.id))
      .map((feature) => ({ feature, installed: false })),
  ];
  return rows.map(({ feature, installed: isInstalled }) => ({
    id: feature.id,
    name: feature.name,
    installed: isInstalled,
    removable: feature.removable,
    requires: feature.requires,
    requiredBy: isInstalled
      ? installed
          .filter((other) => other.requires.includes(feature.id))
          .map((other) => other.id)
      : [],
  }));
}
