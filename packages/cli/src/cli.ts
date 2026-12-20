#!/usr/bin/env node
import { rmSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { parseArgs } from "node:util";
import { GenerationError, UsageError } from "./errors.ts";
import type { Catalog } from "./features.ts";
import { generate, loadCatalog, pendingDirectories } from "./generate.ts";
import {
  applyPlan,
  describeProject,
  openProject,
  planAdd,
  planRemove,
  type Plan,
} from "./project.ts";
import { resolveStack, STACK_IDS, STACKS, type StackId } from "./stacks.ts";
import { VERSION } from "./version.ts";

const USAGE = `Usage: hackzero <command> [options]

Create a blank app:
  hackzero new <directory> --stack <stack> [--with <kits>]

Manage starter kits inside a project:
  hackzero list                  Show installed and available kits
  hackzero install <kits...>     Install kits and the kits they need
  hackzero uninstall <kits...>   Remove kits (migration history is kept)
  hackzero sync-flutter <dir>    Sync a Flutter app's kits with a backend app

Other commands:
  hackzero stacks                Show the available stacks
  hackzero list --stack <stack>  Show the kits of a stack

Options:
  -s, --stack <stack>     ${STACK_IDS.join(", ")}
      --with <kits>       Install these kits right away (comma-separated)
      --flutter <dir>     Sync kits with a companion Flutter app directory
  -C, --dir <project>     Project directory for list, install, uninstall, sync-flutter
      --dry-run           Show what install or uninstall would change
  -h, --help              Show this help
  -v, --version           Show the version

A new app starts blank: layout, landing page and /health. Without --stack or
a directory, an interactive terminal prompts for them. Existing files are
never overwritten, and install refuses files with local changes.`;

const PROJECT_COMMANDS = new Set(["list", "install", "uninstall"]);
const COMMANDS = new Set([
  "new",
  "stacks",
  "sync-flutter",
  ...PROJECT_COMMANDS,
]);

function report(plan: Plan, dryRun: boolean, io: Io) {
  const done = plan.action === "add" ? "Installed" : "Uninstalled";
  const verb = plan.action === "add" ? "install" : "uninstall";
  io.stdout(`${dryRun ? `Would ${verb}` : done}: ${plan.features.join(", ")}`);
  if (plan.added.length)
    io.stdout(`Required kits included: ${plan.added.join(", ")}`);
  for (const path of [...plan.writes.keys()].sort())
    io.stdout(`  write   ${path}`);
  for (const path of [...plan.deletes].sort()) io.stdout(`  delete  ${path}`);
  for (const path of plan.retained.sort())
    io.stdout(`  keep    ${path} (migration history)`);
  for (const name of plan.removePackages) io.stdout(`  npm uninstall ${name}`);
  for (const item of plan.addPackages)
    io.stdout(`  npm install ${item.name}@${item.spec}`);
  if (!dryRun && plan.project.stack !== "typescript" && plan.action === "add") {
    io.stdout("Apply any new migrations before serving requests.");
  }
}

function requirementText(requires: readonly string[], kits: Set<string>) {
  const needed = requires.filter((id) => kits.has(id));
  return needed.length ? ` (requires ${needed.join(", ")})` : "";
}

async function syncFlutterProject(
  backendDir: string,
  flutterDir: string,
  io: Io,
): Promise<void> {
  const backend = await openProject(backendDir);
  if (backend.stack === "flutter") {
    throw new UsageError("Backend project cannot be the flutter stack.");
  }
  const flutter = await openProject(flutterDir);
  if (flutter.stack !== "flutter") {
    throw new UsageError(
      `Target "${flutterDir}" is a ${flutter.stack} project, not flutter.`,
    );
  }
  const backendRows = await describeProject(backend, io.templateDir);
  const wanted = new Set(
    backendRows
      .filter((r) => r.removable && r.installed)
      .map((r) => (r.id === "tasks" ? "toolkit" : r.id)),
  );
  const flutterRows = await describeProject(flutter, io.templateDir);
  const flutterAvailable = new Set(
    flutterRows.filter((r) => r.removable).map((r) => r.id),
  );
  const flutterInstalled = new Set(
    flutterRows.filter((r) => r.removable && r.installed).map((r) => r.id),
  );
  const toInstall = [...wanted].filter(
    (id) => flutterAvailable.has(id) && !flutterInstalled.has(id),
  );
  const toRemove = [...flutterInstalled].filter((id) => !wanted.has(id));
  if (toRemove.length > 0) {
    const plan = await planRemove(flutter, toRemove);
    await applyPlan(plan);
    report(plan, false, io);
  }
  if (toInstall.length > 0) {
    const plan = await planAdd(flutter, toInstall, io.templateDir);
    await applyPlan(plan);
    report(plan, false, io);
  }
  if (toInstall.length === 0 && toRemove.length === 0) {
    io.stdout(`Flutter app at ${flutter.root} is already in sync.`);
  }
}

async function projectCommand(
  command: string,
  names: string[],
  directory: string,
  dryRun: boolean,
  flutterDir: string | undefined,
  io: Io,
): Promise<number> {
  const project = await openProject(directory);
  if (command === "list") {
    if (names.length) throw new UsageError("list takes no kit names.");
    if (dryRun)
      throw new UsageError("--dry-run applies to install and uninstall.");
    const rows = await describeProject(project, io.templateDir);
    const kits = new Set(
      rows.filter((row) => row.removable).map((row) => row.id),
    );
    io.stdout(`${project.root} (${project.stack})`);
    io.stdout(
      `Base app: ${rows
        .filter((row) => !row.removable)
        .map((row) => row.id)
        .join(", ")}`,
    );
    for (const row of rows.filter((item) => item.removable)) {
      const state = row.installed ? "installed" : "available";
      const needed = row.requiredBy.length
        ? `; needed by ${row.requiredBy.join(", ")}`
        : "";
      io.stdout(
        `${row.id}\t${state}\t${row.name}${requirementText(row.requires, kits)}${needed}`,
      );
    }
    return 0;
  }
  const plan =
    command === "install"
      ? await planAdd(project, names, io.templateDir)
      : await planRemove(project, names);
  if (!dryRun) {
    await applyPlan(plan);
    if (flutterDir && project.stack !== "flutter") {
      await syncFlutterProject(project.root, flutterDir, io);
    }
  }
  report(plan, dryRun, io);
  return 0;
}

function parseList(value: string): string[] {
  const items = value
    .split(/[\s,]+/)
    .map((item) => item.trim())
    .filter((item) => item !== "");
  return items.length === 1 && items[0]?.toLowerCase() === "none" ? [] : items;
}

function kitsOf(catalog: Catalog) {
  const kits = catalog.features.filter((feature) => feature.removable);
  return { kits, ids: new Set(kits.map((kit) => kit.id)) };
}

function describeKits(catalog: Catalog, io: Io) {
  const { kits, ids } = kitsOf(catalog);
  for (const kit of kits) {
    io.stdout(`${kit.id}\t${kit.name}${requirementText(kit.requires, ids)}`);
  }
}

async function chooseKits(stack: StackId, io: Io): Promise<string[]> {
  const { kits, ids } = kitsOf(await loadCatalog(stack, io.templateDir));
  io.stdout("Starter kits (install more later with `hackzero install`):");
  for (const kit of kits) {
    io.stdout(`  ${kit.id} - ${kit.name}${requirementText(kit.requires, ids)}`);
  }
  return parseList(
    await io.ask("Kits to install now, comma-separated [none]: "),
  );
}

export interface Io {
  stdout: (text: string) => void;
  stderr: (text: string) => void;
  interactive: boolean;
  ask: (question: string) => Promise<string>;
  templateDir?: string;
  cwd?: string;
}

async function chooseStack(io: Io): Promise<StackId> {
  io.stdout("Choose a stack:");
  STACK_IDS.forEach((id, index) => {
    io.stdout(`  ${String(index + 1)}. ${id} - ${STACKS[id].label}`);
  });
  const answer = (await io.ask("Stack [1]: ")).trim() || "1";
  const index = Number(answer);
  const byNumber = Number.isInteger(index) ? STACK_IDS[index - 1] : undefined;
  return byNumber ?? resolveStack(answer);
}

export async function run(argv: string[], io: Io): Promise<number> {
  try {
    const { values, positionals } = parseArgs({
      args: argv,
      allowPositionals: true,
      strict: true,
      options: {
        stack: { type: "string", short: "s" },
        with: { type: "string" },
        flutter: { type: "string" },
        dir: { type: "string", short: "C" },
        "dry-run": { type: "boolean" },
        help: { type: "boolean", short: "h" },
        version: { type: "boolean", short: "v" },
      },
    });
    if (values.help) {
      io.stdout(USAGE);
      return 0;
    }
    if (values.version) {
      io.stdout(VERSION);
      return 0;
    }
    const [command, ...rest] = positionals;
    if (command === undefined) {
      if (!io.interactive) throw new UsageError("Name a command.");
    } else if (!COMMANDS.has(command)) {
      throw new UsageError(`Unknown command: ${command}.`);
    }

    if (command === "stacks") {
      if (rest.length) throw new UsageError("stacks takes no arguments.");
      for (const id of STACK_IDS) io.stdout(`${id}\t${STACKS[id].label}`);
      return 0;
    }
    if (command === "list" && values.stack !== undefined) {
      if (rest.length || values.dir !== undefined) {
        throw new UsageError("list --stack takes no other arguments.");
      }
      describeKits(
        await loadCatalog(resolveStack(values.stack), io.templateDir),
        io,
      );
      return 0;
    }
    if (command === "sync-flutter") {
      const [flutterTarget] = rest;
      if (rest.length !== 1 || !flutterTarget) {
        throw new UsageError(
          "sync-flutter requires the Flutter project directory.",
        );
      }
      await syncFlutterProject(values.dir ?? io.cwd ?? ".", flutterTarget, io);
      return 0;
    }
    if (command !== undefined && PROJECT_COMMANDS.has(command)) {
      if (values.with !== undefined || values.stack !== undefined) {
        throw new UsageError(`${command} does not take --stack or --with.`);
      }
      if (command !== "list" && rest.length === 0) {
        throw new UsageError(`Name at least one kit to ${command}.`);
      }
      return await projectCommand(
        command,
        rest,
        values.dir ?? io.cwd ?? ".",
        values["dry-run"] ?? false,
        values.flutter,
        io,
      );
    }

    // new (or no command in an interactive terminal)
    if (values.dir !== undefined || values["dry-run"]) {
      throw new UsageError(
        "--dir and --dry-run apply to list, install and uninstall.",
      );
    }
    if (rest.length > 1) {
      throw new UsageError("Give exactly one project directory.");
    }
    let target = rest[0];
    let stack =
      values.stack === undefined ? undefined : resolveStack(values.stack);
    if ((target === undefined || stack === undefined) && !io.interactive) {
      throw new UsageError(
        "A project directory and --stack are required when not running in an interactive terminal.",
      );
    }
    target ??= (await io.ask("Project directory: ")).trim();
    if (target === "") {
      throw new UsageError("A project directory is required.");
    }
    const prompted = stack === undefined;
    stack ??= await chooseStack(io);
    let kits: string[] = [];
    if (values.with !== undefined) kits = parseList(values.with);
    else if (prompted) kits = await chooseKits(stack, io);

    const result = await generate({
      stack,
      target,
      features: { include: kits },
      ...(io.cwd === undefined ? {} : { cwd: io.cwd }),
      ...(io.templateDir === undefined ? {} : { templateDir: io.templateDir }),
    });
    io.stdout(
      `Created a ${stack} app with ${String(result.files)} files in ${result.root}`,
    );
    io.stdout(
      result.kits.length
        ? `Installed kits: ${result.kits.join(", ")}`
        : "No kits installed yet; it is a blank app.",
    );
    if (result.added.length > 0) {
      io.stdout(`Required kits included: ${result.added.join(", ")}`);
    }
    io.stdout("\nNext steps:");
    io.stdout(`  cd ${JSON.stringify(result.root)}`);
    for (const step of STACKS[stack].nextSteps) {
      io.stdout(`  ${step}`);
    }
    io.stdout("  npx hackzero list            # see the starter kits");
    io.stdout("  npx hackzero install <kit>   # add one");
    io.stdout("\nSee README.md for configuration and deployment notes.");
    if (values.flutter && stack !== "flutter") {
      const flutterCatalog = await loadCatalog("flutter", io.templateDir);
      const flutterKits = new Set(
        flutterCatalog.features.filter((f) => f.removable).map((f) => f.id),
      );
      const syncedKits = result.kits
        .map((id) => (id === "tasks" ? "toolkit" : id))
        .filter((id) => flutterKits.has(id));
      const flutterResult = await generate({
        stack: "flutter",
        target: values.flutter,
        features: { include: syncedKits },
        ...(io.cwd === undefined ? {} : { cwd: io.cwd }),
        ...(io.templateDir === undefined
          ? {}
          : { templateDir: io.templateDir }),
      });
      io.stdout(
        `Created paired flutter app with ${String(flutterResult.files)} files in ${flutterResult.root}`,
      );
    }
    return 0;
  } catch (error) {
    if (
      error instanceof UsageError ||
      (error instanceof TypeError && "code" in error)
    ) {
      io.stderr(`${error.message}\n\n${USAGE}`);
      return 2;
    }
    if (error instanceof GenerationError) {
      io.stderr(error.message);
      return 1;
    }
    throw error;
  }
}

function cleanupAndExit(signal: NodeJS.Signals) {
  for (const directory of pendingDirectories) {
    rmSync(directory, { recursive: true, force: true });
  }
  process.stderr.write(`\nInterrupted by ${signal}; no project was created.\n`);
  process.exit(signal === "SIGINT" ? 130 : 143);
}

if (import.meta.main) {
  process.once("SIGINT", cleanupAndExit);
  process.once("SIGTERM", cleanupAndExit);
  const interactive = process.stdin.isTTY && process.stdout.isTTY;
  const prompt = interactive
    ? createInterface({ input: process.stdin, output: process.stdout })
    : undefined;
  try {
    process.exitCode = await run(process.argv.slice(2), {
      stdout: (text) => process.stdout.write(`${text}\n`),
      stderr: (text) => process.stderr.write(`${text}\n`),
      interactive,
      ask: (question) => prompt?.question(question) ?? Promise.resolve(""),
    });
  } finally {
    prompt?.close();
  }
}
