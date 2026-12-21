import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, it } from "node:test";
import { loadTemplate, type TemplateFile } from "../src/archive.ts";
import { GenerationError, UsageError } from "../src/errors.ts";
import {
  catalogFromFiles,
  removeFeatures,
  selectFeatures,
  type Catalog,
} from "../src/features.ts";
import { generate } from "../src/generate.ts";
import { RECIPES } from "../src/recipes.ts";
import { STACK_IDS, type StackId } from "../src/stacks.ts";
import { scratch, templates } from "./helpers.ts";

async function project(stack: StackId) {
  const files = await loadTemplate(await templates(), stack);
  return { files, catalog: catalogFromFiles(files, stack) };
}

/** Every set of optional features that can be left out without breaking a kept feature. */
function validExclusions(catalog: Catalog): string[][] {
  const optional = catalog.features.filter((feature) => feature.removable);
  const sets: string[][] = [];
  for (let mask = 0; mask < 2 ** optional.length; mask++) {
    const excluded = optional
      .filter((_, index) => mask & (1 << index))
      .map((f) => f.id);
    const ok = catalog.features.every(
      (feature) =>
        excluded.includes(feature.id) ||
        feature.requires.every((id) => !excluded.includes(id)),
    );
    if (ok) sets.push(excluded);
  }
  return sets;
}

describe("feature catalog", () => {
  it("offers the same kit IDs and aliases for every stack", async () => {
    const catalogs = await Promise.all(
      STACK_IDS.map(async (stack) => (await project(stack)).catalog),
    );
    const kits = (catalog: Catalog) =>
      Object.fromEntries(
        catalog.features
          .filter((feature) => feature.removable)
          .map((feature) => [feature.id, [...feature.aliases].sort()]),
      );
    const [first, ...others] = catalogs;
    assert.ok(first);
    const expected = kits(first);
    for (const catalog of others) assert.deepEqual(kits(catalog), expected);
  });
  for (const stack of STACK_IDS) {
    it(`has a removal recipe for exactly the optional ${stack} features`, async () => {
      const { catalog } = await project(stack);
      const optional = catalog.features
        .filter((f) => f.removable)
        .map((f) => f.id);
      assert.deepEqual(Object.keys(RECIPES[stack]).sort(), optional.sort());
    });

    it(`removes every valid combination of ${stack} features cleanly`, async () => {
      const { files, catalog } = await project(stack);
      const combinations = validExclusions(catalog);
      assert.ok(combinations.length > 1);
      for (const excluded of combinations) {
        const map = new Map<string, TemplateFile>(
          files.map((file) => [file.path, file]),
        );
        const selection = selectFeatures(catalog, { exclude: excluded });
        const packages = removeFeatures(map, catalog, selection);
        const label = excluded.join(",") || "(none)";

        const manifest = JSON.parse(
          map.get("features.json")?.data.toString() ?? "",
        ) as {
          features: { id: string }[];
        };
        assert.deepEqual(
          manifest.features.map((feature) => feature.id).sort(),
          [...selection.kept].sort(),
          label,
        );
        for (const id of excluded) {
          const feature = catalog.features.find((item) => item.id === id);
          for (const owned of feature?.ownedPaths ?? []) {
            assert.ok(
              ![...map.keys()].some(
                (path) => path === owned || path.startsWith(`${owned}/`),
              ),
              `${label}: ${owned}`,
            );
          }
        }
        const expected = catalog.features
          .filter((feature) => excluded.includes(feature.id))
          .flatMap((feature) => (stack === "laravel" ? [] : feature.packages));
        assert.deepEqual(packages.sort(), [...new Set(expected)].sort(), label);
      }
    });
  }
});

describe("feature selection", () => {
  it("adds requirements to an include list and keeps the base app", async () => {
    const { catalog } = await project("typescript");
    const selection = selectFeatures(catalog, { include: ["profile"] });
    assert.deepEqual(selection.added.sort(), ["auth"]);
    assert.ok(
      selection.kept.includes("auth") && selection.kept.includes("profile"),
    );
    assert.ok(!selection.kept.includes("ai"));
    const none = selectFeatures(catalog, { include: [] });
    assert.ok(
      none.kept.every(
        (id) => !catalog.features.find((f) => f.id === id)?.removable,
      ),
    );
  });

  it("removes dependents before the features they require", async () => {
    const { catalog } = await project("django");
    const { removed } = selectFeatures(catalog, { include: [] });
    assert.deepEqual(removed, [
      "passkeys",
      "email-sign-in",
      "referrals",
      "registration",
      "branding",
      "api-keys",
      "help-portal",
      "maintenance-mode",
      "profile",
      "user-management",
      "support-tickets",
      "audit-logs",
      "system-settings",
      "ai",
      "auth",
    ]);
  });

  it("refuses unknown, retired, base-app and still-needed kits", async () => {
    const { catalog } = await project("laravel");
    assert.throws(
      () => selectFeatures(catalog, { include: ["payments"] }),
      /Unknown laravel kit "payments"/,
    );
    assert.throws(
      () => selectFeatures(catalog, { exclude: ["ui"] }),
      /part of the laravel base app/,
    );
    for (const stack of [
      "typescript",
      "django",
      "laravel",
      "flutter",
    ] as const) {
      const { catalog: edition } = await project(stack);
      for (const kit of [
        "workspace",
        "toolkit",
        "dashboards",
        "analytics",
        "updates",
        "tasks",
        "file-tools",
        "billing",
        "maps",
      ]) {
        assert.throws(
          () => selectFeatures(edition, { include: [kit] }),
          new RegExp(`Unknown ${stack} kit "${kit}"`),
        );
      }
    }
    const { catalog: typescript } = await project("typescript");
    assert.throws(
      () => selectFeatures(typescript, { exclude: ["database"] }),
      /part of the typescript base app/,
    );
    assert.throws(
      () => selectFeatures(catalog, { include: [], exclude: [] }),
      UsageError,
    );
  });

  it("detects drift between recipes and templates", async () => {
    const { files, catalog } = await project("laravel");
    const map = new Map(files.map((file) => [file.path, file]));
    const routes = map.get("routes/web.php");
    assert.ok(routes);
    map.set("routes/web.php", { ...routes, data: Buffer.from("<?php\n") });
    assert.throws(
      () =>
        removeFeatures(
          map,
          catalog,
          selectFeatures(catalog, { exclude: ["ai"] }),
        ),
      /integration point in routes\/web.php/,
    );
  });

  it("detects references a recipe leaves behind", async () => {
    const { files, catalog } = await project("django");
    const map = new Map(files.map((file) => [file.path, file]));
    map.set("docs/notes.md", {
      path: "docs/notes.md",
      mode: 0o644,
      data: Buffer.from("Set AI_API_KEY for RAG."),
    });
    assert.throws(
      () =>
        removeFeatures(
          map,
          catalog,
          selectFeatures(catalog, { exclude: ["ai"] }),
        ),
      GenerationError,
    );
  });
});

describe("selective generation", () => {
  it("removes TypeScript packages with npm and keeps the lockfile consistent", async () => {
    const parent = await scratch("select");
    const result = await generate({
      stack: "typescript",
      target: "lean",
      cwd: parent,
      templateDir: await templates(),
      features: { exclude: ["ai", "email-sign-in"] },
    });
    assert.deepEqual(result.removed.sort(), ["ai", "email-sign-in"]);
    const read = (path: string) => readFile(join(result.root, path), "utf8");
    const pkg = JSON.parse(await read("package.json")) as {
      dependencies: Record<string, string>;
      devDependencies: Record<string, string>;
    };
    for (const name of ["openai", "nodemailer"])
      assert.equal(pkg.dependencies[name], undefined);
    assert.equal(pkg.devDependencies["@types/nodemailer"], undefined);
    assert.ok(pkg.dependencies.next);
    const lock = JSON.parse(await read("package-lock.json")) as {
      packages: Record<string, unknown>;
    };
    for (const name of ["openai", "nodemailer", "@types/nodemailer"]) {
      assert.equal(lock.packages[`node_modules/${name}`], undefined, name);
    }
    assert.doesNotMatch(await read(".env.example"), /AI_API_|SMTP/);
    assert.match(await read(".env.example"), /HACKZERO_SESSION_KEY=/);
    const nav = await read("app/dashboard/page.tsx");
    assert.doesNotMatch(nav, /\/dashboard\/ai|analytics|updates/);
    assert.match(nav, /\/dashboard\/profile/);
  });
});
