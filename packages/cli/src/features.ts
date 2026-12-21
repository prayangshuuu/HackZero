import type { TemplateFile } from "./archive.ts";
import { GenerationError, UsageError } from "./errors.ts";
import { RECIPES } from "./recipes.ts";
import type { StackId } from "./stacks.ts";

export const MANIFEST_PATH = "features.json";

export interface Feature {
  id: string;
  name: string;
  aliases: string[];
  removable: boolean;
  ownedPaths: string[];
  routes: string[];
  packages: string[];
  environmentNames: string[];
  requires: string[];
  conflicts: string[];
}

export interface Catalog {
  stack: StackId;
  features: Feature[];
  raw: Record<string, unknown> & { features: Record<string, unknown>[] };
}

export interface FeatureRequest {
  /** Optional features to keep; their requirements are added. */
  include?: readonly string[];
  /** Optional features to leave out; dependents must be left out too. */
  exclude?: readonly string[];
}

export interface Selection {
  kept: string[];
  /** Removal order: every feature comes before the features it requires. */
  removed: string[];
  /** Requirements added to an include list. */
  added: string[];
}

const strings = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === "string");

/** Parse the installed manifest that ships with a template. */
export function parseCatalog(data: Buffer, stack: StackId): Catalog {
  let raw: unknown;
  try {
    raw = JSON.parse(data.toString("utf8"));
  } catch {
    throw new GenerationError(
      `The ${stack} feature manifest is not valid JSON.`,
    );
  }
  const record = raw as Record<string, unknown>;
  if (
    typeof raw !== "object" ||
    raw === null ||
    record.schemaVersion !== 1 ||
    record.kind !== "installed" ||
    record.stack !== stack ||
    !Array.isArray(record.features)
  ) {
    throw new GenerationError(`The ${stack} feature manifest is unsupported.`);
  }
  const features: Feature[] = [];
  for (const item of record.features as unknown[]) {
    const entry = item as Record<string, unknown>;
    const lists = [
      "aliases",
      "ownedPaths",
      "routes",
      "packages",
      "environmentNames",
      "requires",
      "conflicts",
    ] as const;
    if (
      typeof item !== "object" ||
      item === null ||
      typeof entry.id !== "string" ||
      typeof entry.name !== "string" ||
      typeof entry.removable !== "boolean" ||
      !lists.every((key) => strings(entry[key]))
    ) {
      throw new GenerationError(
        `The ${stack} feature manifest has an invalid entry.`,
      );
    }
    features.push(entry as unknown as Feature);
  }
  const names = features.flatMap((feature) => [feature.id, ...feature.aliases]);
  const ids = new Set(features.map((feature) => feature.id));
  if (
    new Set(names).size !== names.length ||
    features.some((feature) =>
      [...feature.requires, ...feature.conflicts].some((id) => !ids.has(id)),
    )
  ) {
    throw new GenerationError(
      `The ${stack} feature manifest has invalid references.`,
    );
  }
  return {
    stack,
    features,
    raw: record as Catalog["raw"],
  };
}

export function catalogFromFiles(
  files: readonly TemplateFile[],
  stack: StackId,
) {
  const manifest = files.find((file) => file.path === MANIFEST_PATH);
  if (!manifest) {
    throw new GenerationError(`The ${stack} template has no ${MANIFEST_PATH}.`);
  }
  return parseCatalog(manifest.data, stack);
}

function lookup(catalog: Catalog, name: string): Feature {
  const wanted = name.trim().toLowerCase();
  const feature = catalog.features.find(
    (item) => item.id === wanted || item.aliases.includes(wanted),
  );
  if (!feature) {
    const optional = catalog.features
      .filter((item) => item.removable)
      .map((item) => item.id);
    throw new UsageError(
      `Unknown ${catalog.stack} kit "${name}". Starter kits: ${optional.join(", ")}.`,
    );
  }
  return feature;
}

/** Return the features in an order where requirements come first. */
function dependencyOrder(catalog: Catalog, ids: ReadonlySet<string>): string[] {
  const byId = new Map(
    catalog.features.map((feature) => [feature.id, feature]),
  );
  const order: string[] = [];
  const state = new Map<string, "active" | "done">();
  const visit = (id: string) => {
    if (state.get(id) === "done") return;
    if (state.get(id) === "active") {
      throw new GenerationError(`Feature requirements form a cycle at ${id}.`);
    }
    state.set(id, "active");
    for (const requirement of byId.get(id)?.requires ?? []) {
      if (ids.has(requirement)) visit(requirement);
    }
    state.set(id, "done");
    order.push(id);
  };
  for (const feature of catalog.features) {
    if (ids.has(feature.id)) visit(feature.id);
  }
  return order;
}

export function findFeature(catalog: Catalog, name: string): Feature {
  return lookup(catalog, name);
}

export function selectFeatures(
  catalog: Catalog,
  request: FeatureRequest = {},
): Selection {
  const byId = new Map(
    catalog.features.map((feature) => [feature.id, feature]),
  );
  const all = new Set(byId.keys());
  let kept: Set<string>;
  const added: string[] = [];

  if (request.include !== undefined && request.exclude !== undefined) {
    throw new UsageError(
      "Use either a kit list or an exclusion list, not both.",
    );
  }
  if (request.include !== undefined) {
    const wanted = new Set(
      request.include.map((name) => lookup(catalog, name).id),
    );
    kept = new Set();
    const keep = (id: string) => {
      if (kept.has(id)) return;
      kept.add(id);
      for (const requirement of byId.get(id)?.requires ?? []) keep(requirement);
    };
    for (const feature of catalog.features) {
      if (!feature.removable || wanted.has(feature.id)) keep(feature.id);
    }
    for (const id of dependencyOrder(catalog, kept)) {
      if (byId.get(id)?.removable && !wanted.has(id)) added.push(id);
    }
  } else if (request.exclude !== undefined) {
    const excluded = new Set<string>();
    for (const name of request.exclude) {
      const feature = lookup(catalog, name);
      if (!feature.removable) {
        throw new UsageError(
          `${feature.id} is part of the ${catalog.stack} base app and cannot be left out.`,
        );
      }
      excluded.add(feature.id);
    }
    const blocked = catalog.features.flatMap((feature) =>
      excluded.has(feature.id)
        ? []
        : feature.requires
            .filter((id) => excluded.has(id))
            .map((id) => `${feature.id} requires ${id}`),
    );
    if (blocked.length > 0) {
      throw new UsageError(
        `Cannot leave out a kit that another kept kit needs: ${blocked.join("; ")}. Leave out the dependent kits too.`,
      );
    }
    kept = new Set([...all].filter((id) => !excluded.has(id)));
  } else {
    kept = all;
  }

  for (const id of kept) {
    const clash = byId.get(id)?.conflicts.find((other) => kept.has(other));
    if (clash) {
      throw new UsageError(`${id} conflicts with ${clash}; choose one.`);
    }
  }
  const removedSet = new Set([...all].filter((id) => !kept.has(id)));
  return {
    kept: dependencyOrder(catalog, kept),
    removed: dependencyOrder(catalog, removedSet).reverse(),
    added,
  };
}

function countOf(text: string, find: string): number {
  let count = 0;
  for (
    let at = text.indexOf(find);
    at !== -1;
    at = text.indexOf(find, at + 1)
  ) {
    count += 1;
  }
  return count;
}

const SCAN_EXEMPT =
  /^(?:skills|\.agents|\.claude|schemas)\/|^package-lock\.json$/;

function routeNeedle(route: string): string {
  return route.replace(/\[.*$/, "").replace(/^\//, "").replace(/\/$/, "");
}

/**
 * Remove the selected features from an in-memory project: owned files, shared
 * hooks, manifest entries. Returns the packages that the stack's package
 * manager must also remove. Fails on drift or residual references.
 */
export interface RemovalOptions {
  /** Owned paths to keep, such as applied migration history. */
  retain?: (path: string) => boolean;
  /** Skip owned paths that are already absent instead of failing. */
  allowMissing?: boolean;
}

export function removeFeatures(
  files: Map<string, TemplateFile>,
  catalog: Catalog,
  selection: Selection,
  options: RemovalOptions = {},
): string[] {
  const byId = new Map(
    catalog.features.map((feature) => [feature.id, feature]),
  );
  const packages: string[] = [];
  // Retained paths are deliberate history, such as applied migrations.
  const retained = new Set<string>();
  for (const id of selection.removed) {
    const feature = byId.get(id);
    const recipe = RECIPES[catalog.stack][id];
    if (!feature?.removable || !recipe) {
      throw new GenerationError(
        `No removal recipe for ${catalog.stack} feature ${id}.`,
      );
    }
    for (const owned of feature.ownedPaths) {
      const matches = [...files.keys()].filter(
        (path) => path === owned || path.startsWith(`${owned}/`),
      );
      if (matches.length === 0 && !options.allowMissing) {
        throw new GenerationError(
          `Feature ${id} owns ${owned}, which is missing from the template.`,
        );
      }
      for (const path of matches) {
        if (options.retain?.(path)) retained.add(path);
        else files.delete(path);
      }
    }
    for (const edit of recipe) {
      const file = files.get(edit.path);
      const text = file?.data.toString("utf8");
      if (
        !file ||
        text === undefined ||
        (edit.find !== undefined && countOf(text, edit.find) !== 1)
      ) {
        throw new GenerationError(
          `Cannot remove ${id}: its integration point in ${edit.path} was not found exactly once.`,
        );
      }
      const updated = edit.transform
        ? edit.transform(
            text,
            files.get("composer.json")?.data.toString("utf8") ?? "",
          )
        : text.replace(edit.find ?? "", () => edit.replace ?? "");
      files.set(edit.path, { ...file, data: Buffer.from(updated) });
    }
    if (
      catalog.stack !== "laravel" ||
      !recipe.some((edit) => edit.path === "composer.lock")
    ) {
      packages.push(...feature.packages);
    }
  }

  if (selection.removed.length > 0) {
    const manifest = files.get(MANIFEST_PATH);
    if (!manifest) throw new GenerationError(`Missing ${MANIFEST_PATH}.`);
    const kept = new Set(selection.kept);
    const raw = {
      ...catalog.raw,
      features: catalog.raw.features.filter((entry) =>
        kept.has(String(entry.id)),
      ),
    };
    files.set(MANIFEST_PATH, {
      ...manifest,
      data: Buffer.from(`${JSON.stringify(raw, null, 2)}\n`),
    });
  }

  const residual: string[] = [];
  for (const id of selection.removed) {
    const feature = byId.get(id);
    const routes = (feature?.routes ?? []).map(routeNeedle).filter(Boolean);
    const environment = feature?.environmentNames ?? [];
    for (const [path, file] of files) {
      if (SCAN_EXEMPT.test(path) || retained.has(path) || file.data.includes(0))
        continue;
      const text = file.data.toString("utf8");
      for (const route of routes) {
        const literal = route.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const singleSegment = !route.replace(/\/$/, "").includes("/");
        const pattern = route.endsWith("/")
          ? new RegExp(`["'\`]/?${literal}`)
          : new RegExp(`["'\`]/?${literal}(?=[/"'\`?#])`);
        if (singleSegment ? pattern.test(text) : text.includes(route)) {
          residual.push(`${id}: "${route}" in ${path}`);
        }
      }
      for (const name of environment) {
        if (text.includes(name)) residual.push(`${id}: "${name}" in ${path}`);
      }
    }
  }
  if (residual.length > 0) {
    throw new GenerationError(
      `Removal left references behind: ${residual.join("; ")}.`,
    );
  }
  return [...new Set(packages)];
}
