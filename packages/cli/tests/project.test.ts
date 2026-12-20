import assert from "node:assert/strict";
import {
  appendFile,
  mkdir,
  readdir,
  readFile,
  symlink,
  writeFile,
} from "node:fs/promises";
import { join } from "node:path";
import { describe, it } from "node:test";
import { run, type Io } from "../src/cli.ts";
import { generate } from "../src/generate.ts";
import { applyPlan, openProject, planAdd, planRemove } from "../src/project.ts";
import type { StackId } from "../src/stacks.ts";
import { scratch, templates } from "./helpers.ts";

async function snapshot(
  root: string,
  prefix = "",
): Promise<Map<string, string>> {
  const files = new Map<string, string>();
  for (const entry of await readdir(join(root, prefix), {
    withFileTypes: true,
  })) {
    const path = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      for (const [key, value] of await snapshot(root, path))
        files.set(key, value);
    } else {
      files.set(path, await readFile(join(root, path), "utf8"));
    }
  }
  return files;
}

async function create(stack: StackId, name: string, exclude?: string[]) {
  const parent = await scratch(`project-${name}`);
  const { root } = await generate({
    stack,
    target: name,
    cwd: parent,
    templateDir: await templates(),
    ...(exclude ? { features: { exclude } } : {}),
  });
  return root;
}

async function remove(root: string, names: string[]) {
  const plan = await planRemove(await openProject(root), names);
  await applyPlan(plan);
  return plan;
}

async function add(root: string, names: string[]) {
  const plan = await planAdd(await openProject(root), names, await templates());
  await applyPlan(plan);
  return plan;
}

describe("remove and restore", () => {
  it("round-trips Laravel ai back to the generated files", async () => {
    const root = await create("laravel", "round-trip");
    const original = await snapshot(root);
    const plan = await remove(root, ["ai"]);
    assert.deepEqual(plan.features, ["ai"]);
    assert.ok(plan.deletes.includes("app/Http/Controllers/AiController.php"));
    const removed = await snapshot(root);
    assert.doesNotMatch(removed.get("routes/web.php") ?? "", /AiController/);
    assert.doesNotMatch(removed.get(".env.example") ?? "", /AI_API_/);
    assert.equal(removed.has("tests/AiRagTest.php"), false);

    const restored = await add(root, ["ai"]);
    assert.deepEqual(restored.features, ["ai"]);
    assert.deepEqual(await snapshot(root), original);
  });

  it("keeps Django migration history and restores to the matching generated project", async () => {
    const root = await create("django", "history");
    await assert.rejects(
      remove(root, ["workspace"]),
      /toolkit requires workspace/,
    );
    const plan = await remove(root, ["workspace", "toolkit"]);
    assert.deepEqual(plan.features, ["toolkit", "workspace"]);
    assert.deepEqual(plan.retained.sort(), [
      "toolkit/migrations/0001_initial.py",
      "toolkit/migrations/__init__.py",
      "workspace/migrations/0001_initial.py",
      "workspace/migrations/__init__.py",
    ]);
    const files = await snapshot(root);
    assert.ok(files.has("toolkit/migrations/0001_initial.py"));
    assert.ok(!files.has("toolkit/views.py"));
    assert.doesNotMatch(
      files.get("hackzero/settings/base.py") ?? "",
      /"toolkit"/,
    );

    const restored = await add(root, ["toolkit"]);
    assert.deepEqual(restored.features, ["workspace", "toolkit"]);
    const expected = await create("django", "expected");
    assert.deepEqual(await snapshot(root), await snapshot(expected));
  });

  it("installs auth into a blank Laravel app and uninstalls it, keeping its migration", async () => {
    const parent = await scratch("blank-auth");
    const { root } = await generate({
      stack: "laravel",
      target: "blank",
      cwd: parent,
      templateDir: await templates(),
      features: { include: [] },
    });
    const blank = await snapshot(root);
    assert.ok(!blank.has("app/Http/Controllers/SessionController.php"));
    assert.doesNotMatch(blank.get("routes/web.php") ?? "", /dashboard/);

    const installed = await add(root, ["dashboard"]);
    assert.deepEqual(installed.features, ["auth"]);
    const withAuth = await snapshot(root);
    assert.match(withAuth.get("routes/web.php") ?? "", /SessionController/);
    assert.match(withAuth.get(".env.example") ?? "", /HACKZERO_DEMO=/);

    const plan = await remove(root, ["auth"]);
    const migrations = [
      "database/migrations/2026_01_01_000000_create_accounts_and_sessions.php",
      "database/migrations/2026_01_01_000003_create_api_tokens.php",
      "database/migrations/2026_01_01_000009_add_details_to_api_tokens.php",
      "database/migrations/2026_01_01_000010_create_account_settings_tables.php",
      "database/migrations/2026_01_01_000012_create_account_webhooks.php",
      "database/migrations/2026_01_01_000013_add_web_authentication_flows.php",
    ];
    assert.deepEqual(plan.retained, migrations);
    const after = await snapshot(root);
    for (const m of migrations) {
      assert.ok(after.has(m));
      after.delete(m);
    }
    assert.deepEqual(after, blank);
  });

  it("adds requirements when restoring a dependent feature", async () => {
    const parent = await scratch("laravel-requirements");
    const templateDir = await templates();
    const { root } = await generate({
      stack: "laravel",
      target: "with-installed-chat",
      cwd: parent,
      templateDir,
      features: { include: [] },
    });
    const plan = await add(root, ["ai"]);
    assert.deepEqual(plan.features, ["auth", "ai"]);
    assert.deepEqual(plan.added, ["auth"]);
    const expected = await generate({
      stack: "laravel",
      target: "with-bundled-chat",
      cwd: parent,
      templateDir,
      features: { include: ["ai"] },
    });
    assert.deepEqual(await snapshot(root), await snapshot(expected.root));
  });

  it("keeps unrelated local edits when removing", async () => {
    const root = await create("laravel", "local-edit");
    await appendFile(join(root, "routes/web.php"), "// local note\n");
    await writeFile(join(root, "NOTES.md"), "Our hackathon plan.\n");
    await remove(root, ["ai"]);
    assert.match(
      await readFile(join(root, "routes/web.php"), "utf8"),
      /\/\/ local note\n$/,
    );
    assert.equal(
      await readFile(join(root, "NOTES.md"), "utf8"),
      "Our hackathon plan.\n",
    );
  });
});

describe("refusals", () => {
  it("refuses to restore over local changes or different files, changing nothing", async () => {
    const root = await create("laravel", "conflict", ["ai"]);
    await appendFile(join(root, "routes/web.php"), "// local route\n");
    const edited = await snapshot(root);
    await assert.rejects(
      add(root, ["ai"]),
      /routes\/web.php has local changes/,
    );
    assert.deepEqual(await snapshot(root), edited);

    const other = await create("laravel", "existing", ["ai"]);
    await mkdir(join(other, "app/Services"), { recursive: true });
    await writeFile(
      join(other, "app/Services/AiRagService.php"),
      "<?php // mine\n",
    );
    await assert.rejects(add(other, ["ai"]), /AiRagService.php already exists/);
    assert.equal(
      await readFile(join(other, "app/Services/AiRagService.php"), "utf8"),
      "<?php // mine\n",
    );
  });

  it("refuses to write through a symbolic link", async () => {
    const root = await create("laravel", "link", ["ai"]);
    const outside = await scratch("outside");
    await mkdir(join(outside, "ai"), { recursive: true });
    await symlink(join(outside, "ai"), join(root, "resources/views/ai"));
    await assert.rejects(add(root, ["ai"]), /symbolic link/);
    assert.ok(
      !(await readdir(join(outside, "ai"))).includes("index.blade.php"),
    );
  });

  it("refuses removal while other files still reference the feature", async () => {
    const root = await create("django", "residual");
    await writeFile(
      join(root, "NOTES.md"),
      "Set AI_API_KEY before the demo.\n",
    );
    const before = await snapshot(root);
    await assert.rejects(remove(root, ["ai"]), /AI_API_KEY" in NOTES.md/);
    assert.deepEqual(await snapshot(root), before);
  });

  it("refuses base-app features, unknown kits and repeated installs", async () => {
    const root = await create("django", "core");
    await assert.rejects(remove(root, ["ui"]), /part of the django base app/);
    await assert.rejects(remove(root, ["auth"]), /workspace requires auth/);
    await assert.rejects(remove(root, ["payments"]), /Unknown django kit/);
    await assert.rejects(add(root, ["ai"]), /Already installed/);
    await assert.rejects(
      openProject(join(root, "toolkit")),
      /not a HackZero project/,
    );
  });
});

describe("transactions and private files", () => {
  it("rolls back every change when applying fails", async () => {
    const root = await create("laravel", "rollback");
    const before = await snapshot(root);
    const plan = await planRemove(await openProject(root), ["ai"]);
    let writes = 0;
    await assert.rejects(
      applyPlan(plan, {
        afterWrite: () => {
          writes += 1;
          if (writes === 2) throw new Error("disk full");
        },
      }),
      /rolled back: disk full/,
    );
    assert.deepEqual(await snapshot(root), before);
  });

  it("never reads environment files or runtime storage", async () => {
    const root = await create("laravel", "private");
    await writeFile(join(root, ".env"), "AI_API_KEY=fictional-value\n");
    await mkdir(join(root, "storage/framework/sessions"), { recursive: true });
    await writeFile(
      join(root, "storage/framework/sessions/abc"),
      "dashboard/ai",
    );
    await writeFile(
      join(root, ".phpunit.result.cache"),
      '{"AiRagTest":"dashboard/ai"}',
    );
    const plan = await remove(root, ["ai"]);
    assert.ok(
      ![...plan.writes.keys(), ...plan.deletes].some(
        (path) => path.startsWith(".env") && path !== ".env.example",
      ),
    );
    assert.equal(
      await readFile(join(root, ".env"), "utf8"),
      "AI_API_KEY=fictional-value\n",
    );
  });
});

describe("TypeScript packages", () => {
  it("ignores stale build caches when checking for references", async () => {
    const root = await create("typescript", "cache");
    await writeFile(
      join(root, "tsconfig.tsbuildinfo"),
      '{"root":["./app/dashboard/maps/page.tsx"]}',
    );
    await writeFile(join(root, "next-env.d.ts"), "// dashboard/maps\n");
    const plan = await remove(root, ["maps"]);
    assert.deepEqual(plan.features, ["maps"]);
  });

  it("uninstalls offline and reinstalls from the template's ranges", async () => {
    const root = await create("typescript", "packages");
    const before = JSON.parse(
      await readFile(join(root, "package.json"), "utf8"),
    ) as {
      dependencies: Record<string, string>;
    };
    const removed = await remove(root, ["ai"]);
    assert.deepEqual(removed.removePackages, ["openai"]);
    const lean = JSON.parse(
      await readFile(join(root, "package.json"), "utf8"),
    ) as {
      dependencies: Record<string, string>;
    };
    assert.equal(lean.dependencies.openai, undefined);

    const added = await add(root, ["ai"]);
    assert.deepEqual(added.addPackages, [
      { name: "openai", spec: before.dependencies.openai, dev: false },
    ]);
    const restored = JSON.parse(
      await readFile(join(root, "package.json"), "utf8"),
    ) as {
      dependencies: Record<string, string>;
    };
    assert.ok(restored.dependencies.openai);
    const lock = JSON.parse(
      await readFile(join(root, "package-lock.json"), "utf8"),
    ) as {
      packages: Record<string, unknown>;
    };
    assert.ok(lock.packages["node_modules/openai"]);
    assert.ok((await readdir(join(root, "lib/ai"))).length > 0);
  });
});

describe("project commands", () => {
  function io(cwd?: string) {
    const out: string[] = [];
    const err: string[] = [];
    const value: Io = {
      stdout: (text) => out.push(text),
      stderr: (text) => err.push(text),
      interactive: false,
      ask: () => Promise.resolve(""),
      ...(cwd === undefined ? {} : { cwd }),
    };
    return { value, out, err };
  }

  it("lists, previews and applies changes", async () => {
    const root = await create("django", "commands", ["ai"]);
    const templateDir = await templates();
    const listing = io();
    listing.value.templateDir = templateDir;
    assert.equal(await run(["list", "--dir", root], listing.value), 0);
    const text = listing.out.join("\n");
    assert.match(text, /^Base app: core, landing, health, ui$/m);
    assert.match(text, /^ai\tavailable\t/m);
    assert.match(text, /^workspace\tinstalled\t.*needed by toolkit/m);

    const before = await snapshot(root);
    const preview = io(root);
    preview.value.templateDir = templateDir;
    assert.equal(await run(["install", "ai", "--dry-run"], preview.value), 0);
    assert.match(preview.out.join("\n"), /Would install: ai/);
    assert.match(preview.out.join("\n"), /write {3}ai\/rag\.py/);
    assert.deepEqual(await snapshot(root), before);

    const apply = io(root);
    apply.value.templateDir = templateDir;
    assert.equal(await run(["install", "ai"], apply.value), 0);
    assert.match(apply.out.join("\n"), /^Installed: ai$/m);
    assert.ok((await snapshot(root)).has("ai/rag.py"));
  });

  it("rejects mixed options and non-projects", async () => {
    const parent = await scratch("not-project");
    for (const args of [
      ["install", "ai", "--stack", "php"],
      ["uninstall", "ai", "--with", "x"],
      ["list", "x"],
      ["list", "--dry-run"],
      ["list", "--dir", parent],
    ]) {
      const result = io();
      assert.equal(await run(args, result.value), 2, args.join(" "));
    }
  });
});
